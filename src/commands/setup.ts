import {
  ActionRowBuilder,
  ComponentType,
  ContainerBuilder,
  EmbedBuilder,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  TextDisplayBuilder,
} from "discord.js";

import type { BotCommand } from "../types/command.js";

import {
  getGuildLanguage,
  setGuildLanguage,
} from "../settings/guild-settings.ts";

import type {
  GuildLanguage,
} from "../settings/guild-settings.ts";

import {
  getSystemName,
  normalizeLanguage,
  t,
} from "../i18n/index.ts";

import {
  applyEmbedStyle,
} from "../embeds/store.ts";

import {
  renderEmbedContainer,
} from "../embeds/render.ts";

function createSetupStatus(
  title: string,
  description: string,
  color: number,
): ContainerBuilder {
  return new ContainerBuilder()
    .setAccentColor(color)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `## ${title}\n${description}`,
      ),
    );
}

export const setupCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("setup")
    .setDescription("Configure the server system and language."),

  async execute(interaction) {
    if (!interaction.guild) {
      await interaction.reply({
        content: t("en", "setup.guildOnly"),
        ephemeral: true,
      });
      return;
    }

    const guild = interaction.guild;

    let currentLanguage: GuildLanguage | null;

    try {
      currentLanguage = await getGuildLanguage(guild.id);
    } catch (error) {
      console.error(
        `Could not read settings for guild ${guild.id}:`,
        error,
      );

      await interaction.reply({
        content: t("en", "setup.error"),
        ephemeral: true,
      });
      return;
    }

    const displayLanguage = normalizeLanguage(currentLanguage);

    if (
      !interaction.memberPermissions?.has(
        PermissionFlagsBits.Administrator,
      )
    ) {
      await interaction.reply({
        content: t(displayLanguage, "setup.adminOnly"),
        ephemeral: true,
      });
      return;
    }

    const description = [
      "🇪🇬 **العربية**",
      "🇬🇧 **English**",
      "",
      t(displayLanguage, "setup.description"),
      "",
      t(displayLanguage, "setup.choose"),
      "",
      currentLanguage
        ? t(displayLanguage, "setup.current")
        : "",
    ].filter(Boolean).join("\n");

    const embed = applyEmbedStyle(
      guild.id,
      "setup",
      new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle(`⚙️ ${t(displayLanguage, "setup.title")}`)
        .setDescription(description)
        .setFooter({
          text: getSystemName(guild.name),
        })
        .setTimestamp(),
      {
        server: guild.name,
      },
    );

    const languageMenu = new StringSelectMenuBuilder()
      .setCustomId("server_setup_language")
      .setPlaceholder(t(displayLanguage, "setup.choose"))
      .setMinValues(1)
      .setMaxValues(1)
      .addOptions(
        new StringSelectMenuOptionBuilder()
          .setLabel(t(displayLanguage, "setup.arabic"))
          .setDescription(
            t(displayLanguage, "setup.arabicDescription"),
          )
          .setValue("ar")
          .setEmoji("🇪🇬"),

        new StringSelectMenuOptionBuilder()
          .setLabel(t(displayLanguage, "setup.english"))
          .setDescription(
            t(displayLanguage, "setup.englishDescription"),
          )
          .setValue("en")
          .setEmoji("🇬🇧"),
      );

    const row =
      new ActionRowBuilder<StringSelectMenuBuilder>()
        .addComponents(languageMenu);

    await interaction.reply({
      components: [
        renderEmbedContainer(embed),
        row,
      ],
      flags: MessageFlags.Ephemeral | MessageFlags.IsComponentsV2,
    });

    const reply = await interaction.fetchReply();

    const collector = reply.createMessageComponentCollector({
      componentType: ComponentType.StringSelect,
      time: 120_000,
      filter: (selectInteraction) =>
        selectInteraction.customId === "server_setup_language",
    });

    collector.on("collect", async (selectInteraction) => {
      if (selectInteraction.user.id !== interaction.user.id) {
        await selectInteraction.reply({
          content: t(displayLanguage, "setup.otherUser"),
          ephemeral: true,
        });
        return;
      }

      const selectedLanguage = selectInteraction.values[0];

      if (
        selectedLanguage !== "ar" &&
        selectedLanguage !== "en"
      ) {
        await selectInteraction.reply({
          content: t(displayLanguage, "setup.error"),
          ephemeral: true,
        });
        return;
      }

      try {
        const previousLanguage = await getGuildLanguage(guild.id);

        await setGuildLanguage(guild.id, selectedLanguage);

        const confirmation = t(
          selectedLanguage,
          previousLanguage
            ? "setup.changed"
            : "setup.saved",
        );

        await selectInteraction.update({
          components: [
            createSetupStatus(
              selectedLanguage === "ar"
                ? "تم إعداد السيرفر"
                : "Server Setup Complete",
              `✅ ${confirmation}`,
              0x57f287,
            ),
          ],
        });

        collector.stop("saved");
      } catch (error) {
        console.error(
          `Could not save language for guild ${guild.id}:`,
          error,
        );

        await selectInteraction.update({
          components: [
            createSetupStatus(
              selectedLanguage === "ar"
                ? "حدث خطأ"
                : "An Error Occurred",
              t(selectedLanguage, "setup.error"),
              0xed4245,
            ),
          ],
        });

        collector.stop("error");
      }
    });

    collector.on("end", async (_collected, reason) => {
      if (reason === "saved" || reason === "error") {
        return;
      }

      try {
        await interaction.editReply({
          components: [
            createSetupStatus(
              displayLanguage === "ar"
                ? "انتهى وقت الإعداد"
                : "Setup Timed Out",
              t(displayLanguage, "setup.timeout"),
              0xed4245,
            ),
          ],
        });
      } catch (error) {
        console.error(
          "Could not update expired setup menu:",
          error,
        );
      }
    });
  },
};
