
import {
  getGuildLanguageOrDefault,
} from "../settings/guild-settings.ts";

import type {
  GuildLanguage,
} from "../settings/guild-settings.ts";

/**
 * Central command aliases.
 * Only the alias matching the guild's selected language is accepted.
 */
export const COMMAND_ALIASES = {
  warn: {
    ar: "ورن",
    en: "warn",
  },
  timeout: {
    ar: "تايم",
    en: "t",
  },
  removeWarn: {
    ar: "انورن",
    en: "unw",
  },
  removeTimeout: {
    ar: "انتايم",
    en: "unt",
  },
  ban: {
    ar: "بان",
    en: "ban",
  },
  unban: {
    ar: "انبان",
    en: "unban",
  },
  clear: {
    ar: ".مسح",
    en: ".clear",
  },
  giveRole: {
    ar: ".رول",
    en: ".role",
  },
  removeRole: {
    ar: ".انرول",
    en: ".unrole",
  },
  nickname: {
    ar: "n",
    en: "n",
  },
  say: {
    ar: "ساي",
    en: "say",
  },
  lock: {
    ar: "قفل",
    en: "lock",
  },
  unlock: {
    ar: "فتح",
    en: "unlock",
  },
} as const satisfies Record<
  string,
  Record<GuildLanguage, string>
>;

export type CommandAliasKey = keyof typeof COMMAND_ALIASES;

function isCommandAliasKey(
  value: string,
): value is CommandAliasKey {
  return Object.prototype.hasOwnProperty.call(
    COMMAND_ALIASES,
    value,
  );
}

/**
 * Gets the active command name for a guild.
 */
export async function getGuildCommandAlias(
  guildId: string,
  command: CommandAliasKey,
): Promise<string> {
  const language = await getGuildLanguageOrDefault(guildId);

  return COMMAND_ALIASES[command][language];
}

/**
 * Reads a command and returns its arguments.
 *
 * New usage:
 * getLocalizedCommandRemainder(guildId, content, "warn")
 *
 * Legacy usage remains supported:
 * getLocalizedCommandRemainder(guildId, content, "ورن", "warn")
 *
 * Returns null when the command does not match the guild language.
 */
export async function getLocalizedCommandRemainder(
  guildId: string,
  content: string,
  commandOrArabic: CommandAliasKey | string,
  englishCommand?: string,
): Promise<string | null> {
  const language = await getGuildLanguageOrDefault(guildId);

  let aliases: Record<GuildLanguage, string>;

  if (
    englishCommand === undefined &&
    isCommandAliasKey(commandOrArabic)
  ) {
    aliases = COMMAND_ALIASES[commandOrArabic];
  } else if (englishCommand !== undefined) {
    aliases = {
      ar: commandOrArabic,
      en: englishCommand,
    };
  } else {
    return null;
  }

  const activeCommand = aliases[language];
  const normalizedContent = content.trimStart();

  if (normalizedContent.length < activeCommand.length) {
    return null;
  }

  const typedCommand = normalizedContent.slice(
    0,
    activeCommand.length,
  );

  const matches =
    language === "en"
      ? typedCommand.toLowerCase() === activeCommand.toLowerCase()
      : typedCommand === activeCommand;

  if (!matches) {
    return null;
  }

  const remainder = normalizedContent.slice(
    activeCommand.length,
  );

  if (remainder.length > 0 && !/^\s/u.test(remainder)) {
    return null;
  }

  return remainder.trim();
}
