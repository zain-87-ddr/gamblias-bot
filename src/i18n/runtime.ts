
import type { GuildLanguage } from "../settings/guild-settings.ts";
import { getGuildLanguageOrDefault } from "../settings/guild-settings.ts";

/**
 * Returns the correct text for a guild using its saved language.
 * Use this helper for dynamic system messages that need interpolation.
 */
export async function guildText(
  guildId: string,
  arabic: string,
  english: string,
): Promise<string> {
  const language: GuildLanguage =
    await getGuildLanguageOrDefault(guildId);

  return language === "ar" ? arabic : english;
}

/**
 * Returns the saved language for a guild.
 */
export async function getGuildTextLanguage(
  guildId: string,
): Promise<GuildLanguage> {
  return getGuildLanguageOrDefault(guildId);
}
