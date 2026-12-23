
import {
  PermissionFlagsBits,
  SlashCommandBuilder,
} from "discord.js";

import type { BotCommand } from "../types/command.js";

import {
  getGuildLanguageOrDefault,
  setWelcomeChannelId,
} from "../settings/guild-settings.ts";

export const welcomeCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("welcome")
    .setDescription("Set this channel as the welcome channel.")
    .setDescriptionLocalizations({
      ar: "تحديد القناة الحالية كقناة ترحيب بالأعضاء الجدد.",
    })
    .setDefaultMemberPermissions(
      PermissionFlagsBits.Administrator,
    ),

  async execute(interaction) {
    if (!interaction.guild) {
      await interaction.reply({
        content: "This command can only be used inside a server.",
        ephemeral: true,
      });
      return;
    }

    const language = await getGuildLanguageOrDefault(
      interaction.guild.id,
    );

    if (
      !interaction.memberPermissions?.has(
        PermissionFlagsBits.Administrator,
      )
    ) {
      await interaction.reply({
        content:
          language === "ar"
            ? "❌ الأمر ده متاح لمديري السيرفر فقط."
            : "❌ Only server administrators can use this command.",
        ephemeral: true,
      });
      return;
    }

    const channel = interaction.channel;

    if (
      !channel ||
      !channel.isTextBased() ||
      !channel.isSendable()
    ) {
      await interaction.reply({
        content:
          language === "ar"
            ? "❌ لازم تستخدم الأمر داخل قناة نصية."
            : "❌ You must use this command in a text channel.",
        ephemeral: true,
      });
      return;
    }

    try {
      await setWelcomeChannelId(
        interaction.guild.id,
        channel.id,
      );

      await interaction.reply({
        content:
          language === "ar"
            ? `✅ تم تحديد ${channel} كقناة ترحيب.\n\nأي عضو جديد يدخل السيرفر هتتبعت له رسالة الترحيب هنا.`
            : `✅ ${channel} is now the welcome channel.\n\nNew members will receive their welcome message here.`,
        ephemeral: true,
      });
    } catch (error) {
      console.error(
        `Could not save welcome channel for guild ${interaction.guild.id}:`,
        error,
      );

      await interaction.reply({
        content:
          language === "ar"
            ? "❌ حصل خطأ أثناء حفظ إعدادات الترحيب."
            : "❌ An error occurred while saving the welcome settings.",
        ephemeral: true,
      });
    }
  },
};
