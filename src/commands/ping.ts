import { SlashCommandBuilder } from "discord.js";

import type { BotCommand } from "../types/command.js";

import { getGuildLanguage } from "../settings/guild-settings.ts";
import { t } from "../i18n/index.ts";

export const pingCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Check whether the bot is responding.")
    .setDescriptionLocalizations({
      "ar": "اختبر استجابة البوت.",
    }),

  async execute(interaction) {
    const language = interaction.guild
      ? await getGuildLanguage(interaction.guild.id) ?? "en"
      : "en";

    const latency = interaction.client.ws.ping;

    await interaction.reply(
      `${t(language, "ping.response")}\n` +
      `${t(language, "ping.gatewayLatency")}: ${latency}ms`,
    );
  },
};
