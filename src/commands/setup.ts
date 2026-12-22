
import {
  ActionRowBuilder,
  ComponentType,
  EmbedBuilder,
  PermissionFlagsBits,
  SlashCommandBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} from "discord.js";

import type { BotCommand } from "../types/command.js";

import {
  getGuildLanguage,
  setGuildLanguage,
} from "../settings/guild-settings.ts";

import type {
  GuildLanguage,
} from "../settings/guild-settings.ts";

import { t } from "../i18n/index.ts";

export const setupCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("setup")
    .setDescription("Configure the server system and language."),

  async execute(interaction) {
    if (!interaction.guild) {
      await interaction.reply({
        content: "This command must be used inside a server.",
        ephemeral: true,
      });

      return;
    }

    if (
      !interaction.memberPermissions?.has(
        PermissionFlagsBits.Administrator,
      )
    ) {
      await interaction.reply({
        content:
          "You must have Administrator permission to use this command.",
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
        content: "Could not read the server settings.",
        ephemeral: true,
      });

      return;
    }

    const displayLanguage: GuildLanguage =
      currentLanguage ?? "en";

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle("⚙️ Server System Setup")
      .setDescription(
        [
          "🇪🇬 **العربية**",
          "🇬🇧 **English**",
          "",
          "Choose the default language for this server.",
          "اختار اللغة الافتراضية لهذا السيرفر.",
          "",
          currentLanguage
            ? t(displayLanguage, "setup.current")
            : "No language has been selected yet.",
        ].join("\n"),
      )
      .setFooter({
        text: `${guild.name} System`,
      })
      .setTimestamp();

    const languageMenu = new StringSelectMenuBuilder()
      .setCustomId("server_setup_language")
      .setPlaceholder("Choose a language / اختار اللغة")
      .setMinValues(1)
      .setMaxValues(1)
      .addOptions(
        new StringSelectMenuOptionBuilder()
          .setLabel("العربية")
          .setDescription("استخدام النظام باللغة العربية")
          .setValue("ar")
          .setEmoji("🇪🇬"),

        new StringSelectMenuOptionBuilder()
          .setLabel("English")
          .setDescription("Use the system in English")
          .setValue("en")
          .setEmoji("🇬🇧"),
      );

    const row =
      new ActionRowBuilder<StringSelectMenuBuilder>()
        .addComponents(languageMenu);

    await interaction.reply({
      embeds: [embed],
      components: [row],
      ephemeral: true,
    });

    const reply = await interaction.fetchReply();

    const collector = reply.createMessageComponentCollector({
      componentType: ComponentType.StringSelect,
      time: 120_000,
      filter: (selectInteraction) =>
        selectInteraction.user.id === interaction.user.id &&
        selectInteraction.customId === "server_setup_language",
    });

    collector.on("collect", async (selectInteraction) => {
      const selectedLanguage = selectInteraction.values[0];

      if (
        selectedLanguage !== "ar" &&
        selectedLanguage !== "en"
      ) {
        await selectInteraction.reply({
          content: "Invalid language selection.",
          ephemeral: true,
        });

        return;
      }

      try {
        const previousLanguage = await getGuildLanguage(guild.id);

        await setGuildLanguage(
          guild.id,
          selectedLanguage,
        );

        const confirmation = t(
          selectedLanguage,
          previousLanguage
            ? "setup.changed"
            : "setup.saved",
        );

        await selectInteraction.update({
          content: `✅ ${confirmation}`,
          embeds: [],
          components: [],
        });

        collector.stop("saved");
      } catch (error) {
        console.error(
          `Could not save language for guild ${guild.id}:`,
          error,
        );

        await selectInteraction.update({
          content:
            "❌ Could not save the server language. Please try again.",
          embeds: [],
          components: [],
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
          content:
            "Language selection timed out. Run /setup to try again.",
          embeds: [],
          components: [],
        });
      } catch (error) {
        console.error("Could not update expired setup menu:", error);
      }
    });
  },
};
