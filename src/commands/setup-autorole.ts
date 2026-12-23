import {
  RoleSelectMenuBuilder,
  ActionRowBuilder,
  SlashCommandBuilder,
  type ChatInputCommandInteraction,
} from "discord.js";

import type { BotCommand } from "../types/command.js";
import { hasBotPermission } from "../permissions/permissions.ts";
import { getGuildTextLanguage } from "../i18n/runtime.ts";

export const setupAutoRoleCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("autorole")
    .setDescription("Set the automatic role for new members."),

  async execute(interaction: ChatInputCommandInteraction) {
    if (!interaction.guild) {
      await interaction.reply({
        content: "This command must be used inside a server.",
        ephemeral: true,
      });
      return;
    }

    const language = await getGuildTextLanguage(interaction.guild.id);
    const t = (ar: string, en: string) =>
      language === "ar" ? ar : en;

    if (!interaction.member) {
      await interaction.reply({
        content: t(
          "❌ مش قادر أحدد العضو.",
          "❌ Could not identify the member.",
        ),
        ephemeral: true,
      });
      return;
    }

    if (
      !hasBotPermission(
        interaction.guild.id,
        interaction.member,
        "roles.autorole",
      )
    ) {
      await interaction.reply({
        content: t(
          "❌ مش مسموح لك تستخدم Permission **Auto Role**.",
          "❌ You are not allowed to use the **Auto Role** permission.",
        ),
        ephemeral: true,
      });
      return;
    }

    const menu = new RoleSelectMenuBuilder()
      .setCustomId("autorole_select")
      .setPlaceholder(
        t(
          "اختار الرتبة التلقائية",
          "Choose the automatic role",
        ),
      );

    const row =
      new ActionRowBuilder<RoleSelectMenuBuilder>().addComponents(
        menu,
      );

    await interaction.reply({
      content: t(
        [
          "⚙️ **إعداد الرتبة التلقائية**",
          "",
          "اختار الرتبة اللي البوت هيديها تلقائيًا لأي عضو جديد يدخل السيرفر.",
          "",
          "الاختيار بيتحفظ تلقائيًا، وهيفضل موجود بعد إعادة تشغيل البوت.",
        ].join("\n"),
        [
          "⚙️ **Auto Role Setup**",
          "",
          "Choose the role the bot will automatically give to every new member who joins the server.",
          "",
          "Your selection is saved automatically and remains after bot restarts.",
        ].join("\n"),
      ),
      components: [row],
      ephemeral: true,
    });
  },
};
