
import type { GuildLanguage } from "../settings/guild-settings.ts";

const translations = {
  ar: {
    // Setup
    "setup.title": "إعداد النظام",
    "setup.description":
      "أهلًا بيك! اختار اللغة الافتراضية اللي النظام هيستخدمها في السيرفر.",
    "setup.choose": "اختار لغة السيرفر",
    "setup.arabic": "العربية",
    "setup.english": "الإنجليزية",
    "setup.arabicDescription": "استخدام النظام باللغة العربية.",
    "setup.englishDescription": "استخدام النظام باللغة الإنجليزية.",
    "setup.saved": "تم حفظ اللغة العربية بنجاح.",
    "setup.changed": "تم تغيير لغة السيرفر إلى العربية بنجاح.",
    "setup.current": "اللغة الحالية للسيرفر: العربية.",
    "setup.adminOnly": "لازم تكون Administrator لاستخدام إعدادات النظام.",
    "setup.guildOnly": "الأمر ده لازم يتستخدم داخل سيرفر.",
    "setup.timeout": "انتهى وقت اختيار اللغة. استخدم /setup للمحاولة مرة تانية.",
    "setup.error": "حصل خطأ أثناء حفظ إعدادات اللغة.",
    "setup.otherUser": "القائمة دي مخصصة للشخص اللي بدأ الإعداد.",

    // Common
    "common.error": "حصل خطأ غير متوقع. حاول مرة تانية.",
    "common.guildOnly": "الأمر ده لازم يتستخدم داخل سيرفر.",
    "common.permissionDenied": "معندكش صلاحية لاستخدام الأمر ده.",
    "common.botError": "حصل خطأ أثناء تنفيذ العملية.",
    "common.unknown": "غير معروف",
    "common.enabled": "مفعّل",
    "common.disabled": "غير مفعّل",
    "common.none": "لا يوجد",

    // Ping
    "ping.description": "اختبر استجابة البوت.",
    "ping.response": "Pong!",
    "ping.gatewayLatency": "سرعة اتصال البوابة",

    // Logs
    "logs.category": "سجلات النظام",
    "logs.setup.description": "إنشاء قنوات سجلات النظام.",
    "logs.setup.success": "تم إعداد قنوات السجلات بنجاح.",
    "logs.setup.created": "القنوات الجديدة",
    "logs.setup.existing": "القنوات الموجودة مسبقًا",
    "logs.setup.permission": "لازم تكون Administrator لإعداد السجلات.",
    "logs.setup.error": "حصل خطأ أثناء إعداد قنوات السجلات.",

    // Tickets
    "tickets.panel.title": "نظام التذاكر",
    "tickets.panel.description": "اختار نوع التذكرة المناسب من القائمة بالأسفل.",
    "tickets.open": "فتح تذكرة",
    "tickets.close": "قفل التذكرة",
    "tickets.claim": "استلام التذكرة",
    "tickets.addMember": "إضافة عضو",
    "tickets.selectType": "اختار نوع التذكرة",
    "tickets.selectMember": "اختار العضو اللي عايز تضيفه للتذكرة",
    "tickets.created": "تم إنشاء التذكرة بنجاح.",
    "tickets.closed": "تم قفل التذكرة.",
    "tickets.claimed": "تم استلام التذكرة.",
    "tickets.addedMember": "تمت إضافة العضو للتذكرة.",
    "tickets.unknownType": "نوع التذكرة غير معروف.",
    "tickets.noPermission": "معندكش صلاحية لإدارة التذاكر.",
    "tickets.notFound": "مش قادر أوصل للتذكرة.",
    "tickets.duplicate": "عندك تذكرة مفتوحة بالفعل.",
    "tickets.error": "حصل خطأ أثناء تنفيذ عملية التذكرة.",

    // Auto Role
    "autorole.title": "الرتبة التلقائية",
    "autorole.select": "اختار الرتبة التلقائية",
    "autorole.saved": "تم حفظ الرتبة التلقائية.",
    "autorole.error": "حصل خطأ أثناء إعداد الرتبة التلقائية.",
  },

  en: {
    // Setup
    "setup.title": "System Setup",
    "setup.description":
      "Welcome! Choose the default language the system should use in this server.",
    "setup.choose": "Choose the server language",
    "setup.arabic": "Arabic",
    "setup.english": "English",
    "setup.arabicDescription": "Use the system in Arabic.",
    "setup.englishDescription": "Use the system in English.",
    "setup.saved": "The server language has been saved as English.",
    "setup.changed": "The server language has been changed to English.",
    "setup.current": "Current server language: English.",
    "setup.adminOnly": "You must be an Administrator to use system setup.",
    "setup.guildOnly": "This command must be used inside a server.",
    "setup.timeout": "Language selection timed out. Use /setup to try again.",
    "setup.error": "An error occurred while saving the language settings.",
    "setup.otherUser": "This menu belongs to the administrator who started setup.",

    // Common
    "common.error": "An unexpected error occurred. Please try again.",
    "common.guildOnly": "This command must be used inside a server.",
    "common.permissionDenied": "You don't have permission to use this command.",
    "common.botError": "An error occurred while performing this operation.",
    "common.unknown": "Unknown",
    "common.enabled": "Enabled",
    "common.disabled": "Disabled",
    "common.none": "None",

    // Ping
    "ping.description": "Check whether the bot is responding.",
    "ping.response": "Pong!",
    "ping.gatewayLatency": "Gateway latency",

    // Logs
    "logs.category": "system-logs",
    "logs.setup.description": "Create the system logging channels.",
    "logs.setup.success": "The logging channels have been configured successfully.",
    "logs.setup.created": "New channels",
    "logs.setup.existing": "Channels already present",
    "logs.setup.permission": "You must be an Administrator to configure logging.",
    "logs.setup.error": "An error occurred while configuring logging channels.",

    // Tickets
    "tickets.panel.title": "Ticket System",
    "tickets.panel.description": "Choose the appropriate ticket type from the menu below.",
    "tickets.open": "Open Ticket",
    "tickets.close": "Close Ticket",
    "tickets.claim": "Claim Ticket",
    "tickets.addMember": "Add Member",
    "tickets.selectType": "Choose a ticket type",
    "tickets.selectMember": "Choose the member you want to add to this ticket",
    "tickets.created": "The ticket was created successfully.",
    "tickets.closed": "The ticket has been closed.",
    "tickets.claimed": "The ticket has been claimed.",
    "tickets.addedMember": "The member was added to the ticket.",
    "tickets.unknownType": "Unknown ticket type.",
    "tickets.noPermission": "You don't have permission to manage tickets.",
    "tickets.notFound": "I couldn't find this ticket.",
    "tickets.duplicate": "You already have an open ticket.",
    "tickets.error": "An error occurred while processing the ticket.",

    // Auto Role
    "autorole.title": "Automatic Role",
    "autorole.select": "Choose the automatic role",
    "autorole.saved": "The automatic role has been saved.",
    "autorole.error": "An error occurred while configuring the automatic role.",
  },
} as const satisfies Record<GuildLanguage, Record<string, string>>;

export type TranslationKey = keyof typeof translations.ar;

export type TranslationValues = Record<
  string,
  string | number
>;

/**
 * Returns a translated string.
 * Optional values replace placeholders such as {member} or {count}.
 */
export function t(
  language: GuildLanguage,
  key: TranslationKey,
  values?: TranslationValues,
): string {
  let result: string = translations[language][key];

  if (!values) {
    return result;
  }

  for (const [name, value] of Object.entries(values)) {
    result = result.replaceAll(
      `{${name}}`,
      String(value),
    );
  }

  return result;
}

/**
 * Uses English until the guild has selected a language.
 */
export function normalizeLanguage(
  language: GuildLanguage | null | undefined,
): GuildLanguage {
  return language ?? "en";
}

/**
 * Creates a server-specific system identity.
 */
export function getSystemName(guildName: string): string {
  return `${guildName} System`;
}

/**
 * Discord language direction helper.
 */
export function isRightToLeft(
  language: GuildLanguage,
): boolean {
  return language === "ar";
}
