
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  Events,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  type Client,
  type TextChannel,
} from "discord.js";

import {
  getTicketPanelSettings,
} from "./ticket-panel-settings.ts";

import {
  TICKET_TYPES,
  createTicket,
  isValidTicketType,
} from "./ticket.ts";

import {
  findOpenTicketByOwner,
} from "./ticket-store.ts";

import type {
  GuildLanguage,
} from "../settings/guild-settings.ts";

const LANGUAGE_BUTTON_AR = "ticket_panel_language_ar";
const LANGUAGE_BUTTON_EN = "ticket_panel_language_en";
const SERVICE_MENU = "ticket_panel_service_menu";

function getLanguageSettings(
  settings: Awaited<ReturnType<typeof getTicketPanelSettings>>,
  language: GuildLanguage,
) {
  return language === "ar" ? settings.arabic : settings.english;
}

function createLanguageButtons(
  settings: Awaited<ReturnType<typeof getTicketPanelSettings>>,
) {
  const arabic = new ButtonBuilder()
    .setCustomId(LANGUAGE_BUTTON_AR)
    .setLabel(settings.arabic.languageButton || "العربية")
    .setStyle(ButtonStyle.Primary);

  const english = new ButtonBuilder()
    .setCustomId(LANGUAGE_BUTTON_EN)
    .setLabel(settings.english.languageButton || "English")
    .setStyle(ButtonStyle.Secondary);

  if (settings.arabic.languageEmoji.trim()) {
    arabic.setEmoji(settings.arabic.languageEmoji.trim());
  }

  if (settings.english.languageEmoji.trim()) {
    english.setEmoji(settings.english.languageEmoji.trim());
  }

  return new ActionRowBuilder<ButtonBuilder>()
    .addComponents(arabic, english);
}

function createServiceMenu(language: GuildLanguage) {
  const menu = new StringSelectMenuBuilder()
    .setCustomId(SERVICE_MENU)
    .setPlaceholder(
      language === "ar"
        ? "اختار الخدمة المطلوبة"
        : "Choose the required service",
    )
    .setMinValues(1)
    .setMaxValues(1);

  for (const [value, data] of Object.entries(TICKET_TYPES)) {
    const localized = data[language];

    menu.addOptions(
      new StringSelectMenuOptionBuilder()
        .setLabel(localized.name)
        .setDescription(localized.description)
        .setValue(value),
    );
  }

  return new ActionRowBuilder<StringSelectMenuBuilder>()
    .addComponents(menu);
}

export async function sendConfiguredTicketPanel(
  channel: TextChannel,
) {
  const settings = await getTicketPanelSettings(channel.guild.id);
  const content = settings.arabic;

  const embed = new EmbedBuilder()
    .setColor(settings.color)
    .setTitle(content.title)
    .setDescription(content.description)
    .setFooter({
      text: `${channel.guild.name} System • ${content.footer}`,
    })
    .setTimestamp();

  await channel.send({
    embeds: [embed],
    components: [createLanguageButtons(settings)],
  });
}

export function registerTicketPanelFlow(client: Client) {
  client.on(Events.InteractionCreate, async (interaction) => {
    if (!interaction.guild) return;

    try {
      if (
        interaction.isButton() &&
        (
          interaction.customId === LANGUAGE_BUTTON_AR ||
          interaction.customId === LANGUAGE_BUTTON_EN
        )
      ) {
        const language: GuildLanguage =
          interaction.customId === LANGUAGE_BUTTON_AR
            ? "ar"
            : "en";

        const settings = await getTicketPanelSettings(
          interaction.guild.id,
        );

        const languageSettings = getLanguageSettings(
          settings,
          language,
        );

        const embed = new EmbedBuilder()
          .setColor(settings.color)
          .setTitle(languageSettings.servicesTitle)
          .setDescription(languageSettings.servicesDescription);

        await interaction.reply({
          embeds: [embed],
          components: [createServiceMenu(language)],
          ephemeral: true,
        });

        return;
      }

      if (
        interaction.isStringSelectMenu() &&
        interaction.customId === SERVICE_MENU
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
          interaction.message.embeds[0]?.title ===
          (await getTicketPanelSettings(interaction.guild.id))
            .arabic.servicesTitle
            ? "ar"
            : "en";

        await interaction.deferReply({
          ephemeral: true,
        });

        const member = await interaction.guild.members.fetch(
          interaction.user.id,
        );

        const existing = await findOpenTicketByOwner(
          interaction.guild.id,
          member.id,
        );

        if (existing) {
          const existingChannel =
            await interaction.guild.channels.fetch(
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

        const channel = await createTicket(
          interaction.guild,
          member,
          selectedType,
          language,
        );

        await interaction.editReply({
          content: language === "ar"
            ? `تم إنشاء التذكرة: ${channel}`
            : `Your ticket has been created: ${channel}`,
        });
      }
    } catch (error) {
      console.error("[Ticket Panel Flow] Interaction error:", error);

      const message =
        "An error occurred while processing the ticket panel.";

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
