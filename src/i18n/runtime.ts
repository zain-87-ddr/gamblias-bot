
import type { GuildLanguage } from "../settings/guild-settings.ts";

import {
  getGuildLanguageOrDefault,
} from "../settings/guild-settings.ts";

import {
  t,
  type TranslationKey,
  type TranslationValues,
} from "./index.ts";

/**
 * Returns the correct text for a guild.
 * Supports dynamic values such as member names and counts.
 */
export async function guildT(
  guildId: string,
  key: TranslationKey,
  values?: TranslationValues,
): Promise<string> {
  const language = await getGuildLanguageOrDefault(guildId);

  return t(language, key, values);
}

/**
 * Returns the correct language for a guild.
 */
export async function getGuildTextLanguage(
  guildId: string,
): Promise<GuildLanguage> {
  return getGuildLanguageOrDefault(guildId);
}

/**
 * Legacy helper kept for existing systems until they are migrated
 * to the central translation catalog.
 */
export async function guildText(
  guildId: string,
  arabic: string,
  english: string,
): Promise<string> {
  const language = await getGuildLanguageOrDefault(guildId);

  return language === "ar" ? arabic : english;
}
