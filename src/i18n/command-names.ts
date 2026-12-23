import { getGuildLanguageOrDefault } from "../settings/guild-settings.ts";

/**
 * Returns the command arguments when the command matches
 * the active language of the guild. Returns null otherwise.
 */
export async function getLocalizedCommandRemainder(
  guildId: string,
  content: string,
  arabicCommand: string,
  englishCommand: string,
): Promise<string | null> {
  const language = await getGuildLanguageOrDefault(guildId);
  const command =
    language === "ar" ? arabicCommand : englishCommand;

  const normalized = content.trim();

  if (normalized === command) {
    return "";
  }

  if (
    normalized.startsWith(`${command} `) ||
    normalized.startsWith(`${command}\n`)
  ) {
    return normalized.slice(command.length).trim();
  }

  return null;
}
