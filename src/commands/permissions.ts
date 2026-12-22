
import {
  SlashCommandBuilder,
  type ChatInputCommandInteraction,
} from "discord.js";

import type { BotCommand } from "../types/command.js";
import { openPermissionsPanel } from "../permissions/permissions.ts";
import { getGuildLanguageOrDefault } from "../settings/guild-settings.ts";

export const permissionsCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("permissions")
    .setDescription("Manage server permissions."),

  async execute(
    interaction: ChatInputCommandInteraction,
  ) {
    const guild = interaction.guild;

    if (!guild) {
      await interaction.reply({
        content: "This command must be used inside a server.",
        ephemeral: true,
      });
      return;
    }

    await getGuildLanguageOrDefault(guild.id);
    await openPermissionsPanel(interaction);
  },
};
