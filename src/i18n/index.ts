
import type { GuildLanguage } from "../settings/guild-settings.ts";

const translations = {
  ar: {
    "setup.title": "إعداد النظام",
    "setup.description":
      "مرحبًا بك! اختار اللغة الافتراضية التي تريد استخدامها في هذا السيرفر.",
    "setup.choose": "اختار لغة السيرفر",
    "setup.arabic": "العربية",
    "setup.english": "English",
    "setup.arabicDescription": "استخدام النظام باللغة العربية.",
    "setup.englishDescription": "استخدام النظام باللغة الإنجليزية.",
    "setup.saved": "تم حفظ اللغة العربية بنجاح.",
    "setup.changed": "تم تغيير لغة السيرفر إلى العربية بنجاح.",
    "setup.current": "اللغة الحالية للسيرفر: العربية.",
    "setup.adminOnly": "❌ يجب أن تكون Administrator لاستخدام إعدادات النظام.",
    "setup.guildOnly": "❌ يجب استخدام هذا الأمر داخل سيرفر.",
    "setup.timeout": "انتهى وقت اختيار اللغة. استخدم /setup للمحاولة مرة أخرى.",
    "setup.error": "❌ حدث خطأ أثناء حفظ إعدادات اللغة.",
    "setup.otherUser": "هذه القائمة مخصصة للشخص الذي بدأ الإعداد.",
  },

  en: {
    "setup.title": "System Setup",
    "setup.description":
      "Welcome! Choose the default language you want to use in this server.",
    "setup.choose": "Choose the server language",
    "setup.arabic": "Arabic",
    "setup.english": "English",
    "setup.arabicDescription": "Use the system in Arabic.",
    "setup.englishDescription": "Use the system in English.",
    "setup.saved": "The server language has been saved as English.",
    "setup.changed": "The server language has been changed to English.",
    "setup.current": "Current server language: English.",
    "setup.adminOnly": "❌ You must be an Administrator to use system setup.",
    "setup.guildOnly": "❌ This command must be used inside a server.",
    "setup.timeout": "Language selection timed out. Use /setup to try again.",
    "setup.error": "❌ An error occurred while saving the language settings.",
    "setup.otherUser": "This menu belongs to the administrator who started setup.",
  },
} as const;

export type TranslationKey = keyof typeof translations.ar;

export function t(
  language: GuildLanguage,
  key: TranslationKey,
): string {
  return translations[language][key];
}
