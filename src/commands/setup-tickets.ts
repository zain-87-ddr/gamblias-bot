import {
  PermissionFlagsBits,
  SlashCommandBuilder,
} from "discord.js";

import type { BotCommand } from "../types/command.js";
import { sendTicketPanel } from "../tickets/ticket.ts";
import { getGuildLanguageOrDefault } from "../settings/guild-settings.ts";

export const setupTicketsCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("setup-tickets")
    .setDescription("Send the Ticket System panel.")
    .setDescriptionLocalizations({
      ar: "إرسال لوحة نظام التذاكر.",
    })
    .setDefaultMemberPermissions(
      PermissionFlagsBits.Administrator.toString(),
    ),

  async execute(interaction) {
    if (!interaction.guild) {
      await interaction.reply({
        content: "❌ This command must be used inside a server.",
        ephemeral: true,
      });
      return;
    }

    const language = await getGuildLanguageOrDefault(
      interaction.guild.id,
    );

    if (!interaction.channel?.isTextBased()) {
      await interaction.reply({
        content: language === "ar"
          ? "❌ مش قادر أرسل لوحة التذاكر في القناة دي."
          : "❌ I can't send the ticket panel in this channel.",
        ephemeral: true,
      });
      return;
    }

    try {
      await sendTicketPanel(interaction.channel as any);

      await interaction.reply({
        content: language === "ar"
          ? "✅ تم إرسال لوحة نظام التذاكر بنجاح."
          : "✅ The ticket system panel was sent successfully.",
        ephemeral: true,
      });
    } catch (error) {
      console.error("Could not setup ticket system:", error);

      if (!interaction.replied && !interaction.deferred) {
        await interaction.reply({
          content: language === "ar"
            ? "❌ حصل خطأ أثناء إرسال لوحة التذاكر."
            : "❌ An error occurred while sending the ticket panel.",
          ephemeral: true,
        });
      }
    }
  },
};
