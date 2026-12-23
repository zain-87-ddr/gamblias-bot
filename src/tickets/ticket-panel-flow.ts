import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  EmbedBuilder,
  Events,
  ModalBuilder,
  PermissionFlagsBits,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  TextInputBuilder,
  TextInputStyle,
  type Client,
  type Guild,
  type ModalActionRowComponentBuilder,
  type TextChannel,
  type ButtonInteraction,
  type StringSelectMenuInteraction,
  type Interaction,
} from "discord.js";

import {
  getTicketPanelSettings,
  updateTicketPanelSettings,
  type TicketPanelLanguage,
  type TicketPanelButtonStyle,
  type TicketServiceKey,
} from "./ticket-panel-settings.ts";

import {
  createTicket,
  isValidTicketType,
} from "./ticket.ts";

import { findOpenTicketByOwner } from "./ticket-store.ts";
import { applyEmbedStyle } from "../embeds/store.ts";
import type { GuildLanguage } from "../settings/guild-settings.ts";

const LANGUAGE_BUTTON_AR = "ticket_panel_language_ar";
const LANGUAGE_BUTTON_EN = "ticket_panel_language_en";

const SERVICE_MENU_AR = "ticket_panel_service_menu_ar";
const SERVICE_MENU_EN = "ticket_panel_service_menu_en";

const SERVICE_KEYS: TicketServiceKey[] = [
  "complaint",
  "staff_application",
  "suggestion",
  "girls_verification",
  "inquiry",
];

function isServiceKey(value: string): value is TicketServiceKey {
  return SERVICE_KEYS.includes(value as TicketServiceKey);
}

function isButtonStyle(
  value: string,
): value is TicketPanelButtonStyle {
  return (
    value === "primary" ||
    value === "secondary" ||
    value === "success" ||
    value === "danger"
  );
}

function toDiscordButtonStyle(
  value: TicketPanelButtonStyle,
): ButtonStyle {
  switch (value) {
    case "primary":
      return ButtonStyle.Primary;
    case "secondary":
      return ButtonStyle.Secondary;
    case "success":
      return ButtonStyle.Success;
    case "danger":
      return ButtonStyle.Danger;
  }
}

function addOptionalEmoji(
  builder: ButtonBuilder | StringSelectMenuOptionBuilder,
  emoji: string,
) {
  const value = emoji.trim();
  if (!value) return;

  try {
    builder.setEmoji(value);
  } catch {
    // Ignore invalid optional emojis.
  }
}

function createLanguageButtons(
  settings: Awaited<ReturnType<typeof getTicketPanelSettings>>,
) {
  const arabic = new ButtonBuilder()
    .setCustomId(LANGUAGE_BUTTON_AR)
    .setLabel(settings.arabic.languageButton || "العربية")
    .setStyle(toDiscordButtonStyle(settings.arabic.languageButtonStyle));

  const english = new ButtonBuilder()
    .setCustomId(LANGUAGE_BUTTON_EN)
    .setLabel(settings.english.languageButton || "English")
    .setStyle(toDiscordButtonStyle(settings.english.languageButtonStyle));

  addOptionalEmoji(arabic, settings.arabic.languageEmoji);
  addOptionalEmoji(english, settings.english.languageEmoji);

  return new ActionRowBuilder<ButtonBuilder>()
    .addComponents(arabic, english);
}

function createServiceMenu(
  language: GuildLanguage,
  settings: Awaited<ReturnType<typeof getTicketPanelSettings>>,
) {
  const languageSettings =
    language === "ar" ? settings.arabic : settings.english;

  const menu = new StringSelectMenuBuilder()
    .setCustomId(
      language === "ar" ? SERVICE_MENU_AR : SERVICE_MENU_EN,
    )
    .setPlaceholder(
      languageSettings.servicesMenuPlaceholder ||
        (language === "ar"
          ? "اختار الخدمة المطلوبة"
          : "Choose the required service"),
    )
    .setMinValues(1)
    .setMaxValues(1);

  for (const key of SERVICE_KEYS) {
    const service = settings.services[key][language];

    const option = new StringSelectMenuOptionBuilder()
      .setLabel(service.name.slice(0, 100))
      .setDescription(service.description.slice(0, 100))
      .setValue(key);

    addOptionalEmoji(option, service.emoji);
    menu.addOptions(option);
  }

  return new ActionRowBuilder<StringSelectMenuBuilder>()
    .addComponents(menu);
}

function createConfiguredPanelEmbed(
  guild: Guild,
  settings: Awaited<ReturnType<typeof getTicketPanelSettings>>,
) {
  return applyEmbedStyle(
    guild.id,
    "ticket-panel",
    new EmbedBuilder()
      .setColor(settings.color)
      .setTitle(settings.arabic.title)
      .setDescription(settings.arabic.description)
      .setFooter({
        text: `${guild.name} System • ${settings.arabic.footer}`,
      })
      .setTimestamp(),
    {
      server: guild.name,
    },
  );
}

export async function sendConfiguredTicketPanel(
  channel: TextChannel,
) {
  const settings = await getTicketPanelSettings(channel.guild.id);

  const embed = createConfiguredPanelEmbed(
    channel.guild,
    settings,
  );

  const message = await channel.send({
    embeds: [embed],
    components: [createLanguageButtons(settings)],
  });

  await updateTicketPanelSettings(channel.guild.id, {
    panelMessageId: message.id,
  });

  return message;
}

async function refreshConfiguredPanel(guild: Guild) {
  const settings = await getTicketPanelSettings(guild.id);

  if (!settings.panelMessageId) return;

  const channelConfig = await import("./ticket-store.ts")
    .then((module) => module.getTicketGuildConfig(guild.id));

  if (!channelConfig.panelChannelId) return;

  const channel = await guild.channels.fetch(
    channelConfig.panelChannelId,
  ).catch(() => null);

  if (!channel || channel.type !== ChannelType.GuildText) return;

  const message = await channel.messages.fetch(
    settings.panelMessageId,
  ).catch(() => null);

  if (!message) return;

  const embed = createConfiguredPanelEmbed(
    guild,
    settings,
  );

  await message.edit({
    embeds: [embed],
    components: [createLanguageButtons(settings)],
  });
}

function createTextInput(
  id: string,
  label: string,
  value: string,
  style: TextInputStyle,
  maxLength: number,
) {
  const input = new TextInputBuilder()
    .setCustomId(id)
    .setLabel(label)
    .setStyle(style)
    .setRequired(false)
    .setMaxLength(maxLength);

  if (value) {
    input.setValue(value.slice(0, maxLength));
  }

  return input;
}

function addModalInput(
  modal: ModalBuilder,
  input: TextInputBuilder,
) {
  modal.addComponents(
    new ActionRowBuilder<ModalActionRowComponentBuilder>()
      .addComponents(input),
  );
}

async function showPanelModal(
  interaction: ButtonInteraction,
  language: TicketPanelLanguage,
) {
  const settings = await getTicketPanelSettings(interaction.guild!.id);
  const values = language === "ar" ? settings.arabic : settings.english;

  const modal = new ModalBuilder()
    .setCustomId(`tpe:panel-modal:${language}`)
    .setTitle(
      language === "ar" ? "تعديل محتوى اللوحة" : "Edit Panel Content",
    );

  addModalInput(
    modal,
    createTextInput("panel_title", "Panel title", values.title, TextInputStyle.Short, 256),
  );
  addModalInput(
    modal,
    createTextInput("panel_description", "Panel description", values.description, TextInputStyle.Paragraph, 1000),
  );
  addModalInput(
    modal,
    createTextInput("panel_footer", "Footer", values.footer, TextInputStyle.Short, 200),
  );
  addModalInput(
    modal,
    createTextInput("services_title", "Services menu title", values.servicesTitle, TextInputStyle.Short, 100),
  );
  addModalInput(
    modal,
    createTextInput("services_description", "Services menu description", values.servicesDescription, TextInputStyle.Paragraph, 1000),
  );

  await interaction.showModal(modal);
}

async function showLanguageButtonModal(
  interaction: ButtonInteraction,
  language: TicketPanelLanguage,
) {
  const settings = await getTicketPanelSettings(interaction.guild!.id);
  const values = language === "ar" ? settings.arabic : settings.english;

  const modal = new ModalBuilder()
    .setCustomId(`tpe:language-button-modal:${language}`)
    .setTitle(
      language === "ar" ? "تعديل زر اللغة" : "Edit Language Button",
    );

  addModalInput(
    modal,
    createTextInput("language_button_label", "Button label", values.languageButton, TextInputStyle.Short, 80),
  );
  addModalInput(
    modal,
    createTextInput("language_button_emoji", "Emoji (optional)", values.languageEmoji, TextInputStyle.Short, 100),
  );

  await interaction.showModal(modal);
}

async function showComponentSettingsModal(
  interaction: ButtonInteraction,
  language: TicketPanelLanguage,
) {
  const settings = await getTicketPanelSettings(interaction.guild!.id);
  const values = language === "ar" ? settings.arabic : settings.english;

  const modal = new ModalBuilder()
    .setCustomId(`tpe:components-modal:${language}`)
    .setTitle(
      language === "ar"
        ? "إعدادات الأزرار والقائمة"
        : "Button and Menu Settings",
    );

  addModalInput(
    modal,
    createTextInput(
      "language_button_style",
      language === "ar"
        ? "لون الزر: primary / secondary / success / danger"
        : "Button style: primary / secondary / success / danger",
      values.languageButtonStyle,
      TextInputStyle.Short,
      20,
    ),
  );

  addModalInput(
    modal,
    createTextInput(
      "services_menu_placeholder",
      language === "ar"
        ? "النص الظاهر أعلى قائمة الخدمات"
        : "Service menu placeholder",
      values.servicesMenuPlaceholder,
      TextInputStyle.Short,
      150,
    ),
  );

  await interaction.showModal(modal);
}

async function showServiceModal(
  interaction: StringSelectMenuInteraction,
  language: TicketPanelLanguage,
) {
  const key = interaction.values[0];

  if (!isServiceKey(key)) {
    await interaction.reply({
      content: "Invalid service.",
      ephemeral: true,
    });
    return;
  }

  const settings = await getTicketPanelSettings(interaction.guild!.id);
  const values = settings.services[key][language];

  const modal = new ModalBuilder()
    .setCustomId(`tpe:service-modal:${language}:${key}`)
    .setTitle(language === "ar" ? "تعديل الخدمة" : "Edit Service");

  addModalInput(
    modal,
    createTextInput("service_name", "Service name", values.name, TextInputStyle.Short, 100),
  );
  addModalInput(
    modal,
    createTextInput("service_description", "Service description", values.description, TextInputStyle.Paragraph, 100),
  );
  addModalInput(
    modal,
    createTextInput("service_emoji", "Emoji (optional)", values.emoji, TextInputStyle.Short, 100),
  );

  await interaction.showModal(modal);
}

async function showEditorOptions(
  interaction: ButtonInteraction,
  language: TicketPanelLanguage,
) {
  const settings = await getTicketPanelSettings(interaction.guild!.id);

  const serviceMenu = new StringSelectMenuBuilder()
    .setCustomId(`tpe:service:${language}`)
    .setPlaceholder(
      language === "ar"
        ? "اختار الخدمة اللي عايز تعدّلها"
        : "Choose a service to edit",
    );

  for (const key of SERVICE_KEYS) {
    const service = settings.services[key][language];

    serviceMenu.addOptions(
      new StringSelectMenuOptionBuilder()
        .setLabel(service.name.slice(0, 100))
        .setDescription(service.description.slice(0, 100))
        .setValue(key),
    );
  }

  const buttons = new ActionRowBuilder<ButtonBuilder>()
    .addComponents(
      new ButtonBuilder()
        .setCustomId(`tpe:panel:${language}`)
        .setLabel(language === "ar" ? "تعديل نصوص اللوحة" : "Edit Panel Text")
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId(`tpe:language-button:${language}`)
        .setLabel(language === "ar" ? "تعديل زر اللغة" : "Edit Language Button")
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId(`tpe:components:${language}`)
        .setLabel(
          language === "ar"
            ? "إعدادات الأزرار والقائمة"
            : "Button and Menu Settings",
        )
        .setStyle(ButtonStyle.Secondary),
    );

  const menuRow = new ActionRowBuilder<StringSelectMenuBuilder>()
    .addComponents(serviceMenu);

  await interaction.update({
    content: language === "ar"
      ? "اختار الجزء اللي عايز تعدّله."
      : "Choose the part you want to edit.",
    components: [buttons, menuRow],
  });
}

async function handleEditorInteraction(
  interaction: Interaction,
): Promise<boolean> {
  if (!interaction.guild) return false;

  if (
    interaction.isButton() &&
    interaction.customId.startsWith("tpe:")
  ) {
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
      await interaction.reply({
        content: "Administrator permission is required.",
        ephemeral: true,
      });
      return true;
    }

    const parts = interaction.customId.split(":");

    if (parts[1] === "language") {
      const language = parts[2] as TicketPanelLanguage;
      if (language !== "ar" && language !== "en") return true;

      await showEditorOptions(interaction, language);
      return true;
    }

    if (parts[1] === "panel") {
      const language = parts[2] as TicketPanelLanguage;
      if (language !== "ar" && language !== "en") return true;

      await showPanelModal(interaction, language);
      return true;
    }

    if (parts[1] === "language-button") {
      const language = parts[2] as TicketPanelLanguage;
      if (language !== "ar" && language !== "en") return true;

      await showLanguageButtonModal(interaction, language);
      return true;
    }

    if (parts[1] === "components") {
      const language = parts[2] as TicketPanelLanguage;
      if (language !== "ar" && language !== "en") return true;

      await showComponentSettingsModal(interaction, language);
      return true;
    }
  }

  if (
    interaction.isStringSelectMenu() &&
    interaction.customId.startsWith("tpe:service:")
  ) {
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
      await interaction.reply({
        content: "Administrator permission is required.",
        ephemeral: true,
      });
      return true;
    }

    const language: TicketPanelLanguage =
      interaction.customId.endsWith(":ar") ? "ar" : "en";

    await showServiceModal(interaction, language);
    return true;
  }

  if (
    interaction.isModalSubmit() &&
    interaction.customId.startsWith("tpe:")
  ) {
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
      await interaction.reply({
        content: "Administrator permission is required.",
        ephemeral: true,
      });
      return true;
    }

    const parts = interaction.customId.split(":");
    const language = parts[2] as TicketPanelLanguage;

    if (language !== "ar" && language !== "en") return true;

    if (parts[1] === "panel-modal") {
      const values = {
        title: interaction.fields.getTextInputValue("panel_title"),
        description: interaction.fields.getTextInputValue("panel_description"),
        footer: interaction.fields.getTextInputValue("panel_footer"),
        servicesTitle: interaction.fields.getTextInputValue("services_title"),
        servicesDescription: interaction.fields.getTextInputValue("services_description"),
      };

      await updateTicketPanelSettings(
        interaction.guild.id,
        language === "ar" ? { arabic: values } : { english: values },
      );

      await refreshConfiguredPanel(interaction.guild);

      await interaction.reply({
        content: language === "ar"
          ? "تم حفظ تعديلات اللوحة."
          : "Panel changes saved.",
        ephemeral: true,
      });
      return true;
    }

    if (parts[1] === "language-button-modal") {
      const values = {
        languageButton: interaction.fields.getTextInputValue("language_button_label"),
        languageEmoji: interaction.fields.getTextInputValue("language_button_emoji"),
      };

      await updateTicketPanelSettings(
        interaction.guild.id,
        language === "ar" ? { arabic: values } : { english: values },
      );

      await refreshConfiguredPanel(interaction.guild);

      await interaction.reply({
        content: language === "ar"
          ? "تم حفظ تعديلات زر اللغة."
          : "Language button changes saved.",
        ephemeral: true,
      });
      return true;
    }

    if (parts[1] === "components-modal") {
      const style = interaction.fields
        .getTextInputValue("language_button_style")
        .trim()
        .toLowerCase();

      const placeholder = interaction.fields
        .getTextInputValue("services_menu_placeholder")
        .trim();

      if (!isButtonStyle(style)) {
        await interaction.reply({
          content: language === "ar"
            ? "لون الزر غير صحيح. استخدم primary أو secondary أو success أو danger."
            : "Invalid button style. Use primary, secondary, success, or danger.",
          ephemeral: true,
        });
        return true;
      }

      if (!placeholder) {
        await interaction.reply({
          content: language === "ar"
            ? "لازم تكتب نص قائمة الخدمات."
            : "The service menu placeholder cannot be empty.",
          ephemeral: true,
        });
        return true;
      }

      await updateTicketPanelSettings(interaction.guild.id, {
        [language === "ar" ? "arabic" : "english"]: {
          languageButtonStyle: style,
          servicesMenuPlaceholder: placeholder,
        },
      });

      await refreshConfiguredPanel(interaction.guild);

      await interaction.reply({
        content: language === "ar"
          ? "تم حفظ إعدادات الأزرار والقائمة."
          : "Button and menu settings saved.",
        ephemeral: true,
      });
      return true;
    }

    if (parts[1] === "service-modal") {
      const key = parts[3];
      if (!key || !isServiceKey(key)) return true;

      const values = {
        name: interaction.fields.getTextInputValue("service_name"),
        description: interaction.fields.getTextInputValue("service_description"),
        emoji: interaction.fields.getTextInputValue("service_emoji"),
      };

      await updateTicketPanelSettings(interaction.guild.id, {
        services: {
          [key]: {
            [language]: values,
          },
        },
      });

      await interaction.reply({
        content: language === "ar"
          ? "تم حفظ تعديلات الخدمة."
          : "Service changes saved.",
        ephemeral: true,
      });
      return true;
    }
  }

  return false;
}

export function registerTicketPanelFlow(client: Client) {
  client.on(Events.InteractionCreate, async (interaction) => {
    if (!interaction.guild) return;

    try {
      if (await handleEditorInteraction(interaction)) return;

      if (
        interaction.isButton() &&
        (
          interaction.customId === LANGUAGE_BUTTON_AR ||
          interaction.customId === LANGUAGE_BUTTON_EN
        )
      ) {
        const language: GuildLanguage =
          interaction.customId === LANGUAGE_BUTTON_AR ? "ar" : "en";

        const settings = await getTicketPanelSettings(interaction.guild.id);
        const languageSettings =
          language === "ar" ? settings.arabic : settings.english;

        const embed = applyEmbedStyle(
          interaction.guild.id,
          "ticket-services",
          new EmbedBuilder()
            .setColor(settings.color)
            .setTitle(languageSettings.servicesTitle)
            .setDescription(languageSettings.servicesDescription),
          {
            server: interaction.guild.name,
          },
        );

        await interaction.reply({
          embeds: [embed],
          components: [createServiceMenu(language, settings)],
          ephemeral: true,
        });
        return;
      }

      if (
        interaction.isStringSelectMenu() &&
        (
          interaction.customId === SERVICE_MENU_AR ||
          interaction.customId === SERVICE_MENU_EN
        )
      ) {
        const selectedType = interaction.values[0];

        if (!isValidTicketType(selectedType)) {
          await interaction.reply({
            content: "Invalid ticket service.",
            ephemeral: true,
          });
          return;
        }

        const language: GuildLanguage =
          interaction.customId === SERVICE_MENU_AR ? "ar" : "en";

        await interaction.deferReply({ ephemeral: true });

        const member = await interaction.guild.members.fetch(
          interaction.user.id,
        );

        const existing = await findOpenTicketByOwner(
          interaction.guild.id,
          member.id,
        );

        if (existing) {
          const existingChannel = await interaction.guild.channels.fetch(
            existing.channelId,
          ).catch(() => null);

          if (existingChannel) {
            await interaction.editReply({
              content: language === "ar"
                ? `عندك تذكرة مفتوحة بالفعل: ${existingChannel}`
                : `You already have an open ticket: ${existingChannel}`,
            });
            return;
          }
        }

        const settings = await getTicketPanelSettings(interaction.guild.id);
        const customTypeName =
          settings.services[selectedType as TicketServiceKey][language].name;

        const channel = await createTicket(
          interaction.guild,
          member,
          selectedType,
          language,
          customTypeName,
        );

        await interaction.editReply({
          content: language === "ar"
            ? `تم إنشاء التذكرة: ${channel}`
            : `Your ticket has been created: ${channel}`,
        });
      }
    } catch (error) {
      console.error("[Ticket Panel Flow] Interaction error:", error);

      const message = "An error occurred while processing the ticket panel.";

      if (interaction.isRepliable()) {
        if (interaction.deferred || interaction.replied) {
          await interaction.followUp({
            content: message,
            ephemeral: true,
          }).catch(() => null);
        } else {
          await interaction.reply({
            content: message,
            ephemeral: true,
          }).catch(() => null);
        }
      }
    }
  });
}
