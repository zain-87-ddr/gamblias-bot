
import {
  PermissionFlagsBits,
  SlashCommandBuilder,
} from "discord.js";

import type { BotCommand } from "../types/command.js";

import {
  getTicketPanelSettings,
} from "../tickets/ticket-panel-settings.ts";

export const ticketPanelEditCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("ticket-panel-edit")
    .setDescription("Open the ticket panel editor.")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    if (!interaction.guild) {
      await interaction.reply({
        content: "This command must be used inside a server.",
        ephemeral: true,
      });
      return;
    }

    const settings = await getTicketPanelSettings(interaction.guild.id);

    await interaction.reply({
      content: [
        "**Ticket Panel Editor**",
        "",
        "Current saved configuration:",
        `Arabic title: ${settings.arabic.title}`,
        `English title: ${settings.english.title}`,
        "",
        "The editor controls will be connected in the next implementation batch.",
      ].join("\n"),
      ephemeral: true,
    });
  },
};
