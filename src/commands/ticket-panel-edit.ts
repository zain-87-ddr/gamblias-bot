
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from "discord.js";

import type { BotCommand } from "../types/command.js";

export const ticketPanelEditCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("ticket-panel-edit")
    .setDescription("Edit the ticket panel and its services.")
    .setDefaultMemberPermissions(
      PermissionFlagsBits.Administrator,
    ),

  async execute(interaction) {
    if (!interaction.guild) {
      await interaction.reply({
        content: "This command must be used inside a server.",
        ephemeral: true,
      });
      return;
    }

    const row = new ActionRowBuilder<ButtonBuilder>()
      .addComponents(
        new ButtonBuilder()
          .setCustomId("tpe:language:ar")
          .setLabel("تعديل العربية")
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId("tpe:language:en")
          .setLabel("Edit English")
          .setStyle(ButtonStyle.Secondary),
      );

    await interaction.reply({
      content: [
        "**Ticket Panel Editor**",
        "",
        "اختار اللغة اللي عايز تعدّل إعداداتها.",
        "Choose which language you want to edit.",
      ].join("\n"),
      components: [row],
      ephemeral: true,
    });
  },
};
