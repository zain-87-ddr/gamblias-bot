import {
  ChannelType,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from "discord.js";

import type { BotCommand } from "../types/command.ts";
import { getGuildLanguageOrDefault } from "../settings/guild-settings.ts";
import { t, getSystemName } from "../i18n/index.ts";

const CATEGORY_NAME = "SYSTEM LOGS";

const LOG_CHANNELS = [
  "ban",
  "timeout",
  "warn",
  "clear",
  "automod",
  "member",
  "message",
  "vc",
  "ticket",
  "channel",
  "nickname",
  "role",
] as const;

export const setupLogSystemCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("setup-log-system")
    .setDescription("Create the server logging system.")
    .setDescriptionLocalizations({
      ar: "إنشاء نظام سجلات السيرفر.",
    }),

  async execute(interaction) {
    const guild = interaction.guild;

    if (!guild) {
      await interaction.reply({
        content: "This command must be used inside a server.",
        ephemeral: true,
      });
      return;
    }

    const language = await getGuildLanguageOrDefault(guild.id);

    if (
      !interaction.memberPermissions?.has(
        PermissionFlagsBits.Administrator,
      )
    ) {
      await interaction.reply({
        content: t(language, "logs.setup.permission"),
        ephemeral: true,
      });
      return;
    }

    await interaction.deferReply({ ephemeral: true });

    try {
      const channels = await guild.channels.fetch();

      const existingCategory = channels.find(
        (channel) =>
          channel?.type === ChannelType.GuildCategory &&
          [
            CATEGORY_NAME,
            "LOGS",
            "GAMBLIAS LOGS",
          ].includes(channel.name),
      );

      const category =
        existingCategory ??
        await guild.channels.create({
          name: CATEGORY_NAME,
          type: ChannelType.GuildCategory,
        });

      let created = 0;
      let existing = 0;

      for (const name of LOG_CHANNELS) {
        const existingChannel = channels.find(
          (channel) =>
            channel?.type === ChannelType.GuildText &&
            channel.name === name &&
            channel.parentId === category.id,
        );

        if (existingChannel) {
          existing++;
          continue;
        }

        await guild.channels.create({
          name,
          type: ChannelType.GuildText,
          parent: category.id,
        });

        created++;
      }

      const successText =
        language === "ar"
          ? [
              "✅ تم إعداد نظام السجلات بنجاح.",
              "",
              `**التصنيف:** \`${category.name}\``,
              `**القنوات الجديدة:** \`${created}\``,
              `**القنوات الموجودة مسبقًا:** \`${existing}\``,
            ].join("\n")
          : [
              "✅ The logging system has been configured successfully.",
              "",
              `**Category:** \`${category.name}\``,
              `**New channels:** \`${created}\``,
              `**Existing channels:** \`${existing}\``,
            ].join("\n");

      await interaction.editReply({
        content: `${successText}\n\n*${getSystemName(guild.name)}*`,
      });
    } catch (error) {
      console.error(
        `[Logs] Failed to configure logging for ${guild.id}:`,
        error,
      );

      await interaction.editReply({
        content: t(language, "logs.setup.error"),
      });
    }
  },
};
