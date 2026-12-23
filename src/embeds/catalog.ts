import type { EmbedTemplate } from "./store.ts";

export type EmbedTemplateOption = {
  value: EmbedTemplate;
  en: string;
  ar: string;
  placeholders: string[];
};

export const EMBED_TEMPLATES: EmbedTemplateOption[] = [
  {
    value: "system",
    en: "System Messages",
    ar: "رسائل النظام",
    placeholders: ["{content}"],
  },
  {
    value: "setup",
    en: "Server Setup",
    ar: "إعداد السيرفر",
    placeholders: ["{server}"],
  },
  {
    value: "warning",
    en: "Warning",
    ar: "تحذير",
    placeholders: ["{member}", "{moderator}", "{reason}", "{count}"],
  },
  {
    value: "max-warning",
    en: "Maximum Warnings",
    ar: "تجاوز الحد الأقصى للتحذيرات",
    placeholders: ["{member}", "{moderator}", "{reason}", "{count}"],
  },
  {
    value: "timeout",
    en: "Timeout",
    ar: "إسكات مؤقت",
    placeholders: ["{member}", "{moderator}", "{reason}", "{duration}"],
  },
  {
    value: "untimeout",
    en: "Remove Timeout",
    ar: "إلغاء الإسكات",
    placeholders: ["{member}", "{moderator}"],
  },
  {
    value: "ban",
    en: "Ban",
    ar: "حظر",
    placeholders: ["{member}", "{moderator}", "{reason}"],
  },
  {
    value: "unban",
    en: "Unban",
    ar: "إلغاء الحظر",
    placeholders: ["{member}", "{moderator}"],
  },
  {
    value: "clear",
    en: "Clear Messages",
    ar: "مسح الرسائل",
    placeholders: ["{amount}", "{moderator}", "{channel}"],
  },
  {
    value: "role-add",
    en: "Role Added",
    ar: "إضافة رتبة",
    placeholders: ["{member}", "{moderator}", "{role}"],
  },
  {
    value: "role-remove",
    en: "Role Removed",
    ar: "إزالة رتبة",
    placeholders: ["{member}", "{moderator}", "{role}"],
  },
  {
    value: "lock",
    en: "Lock Channel",
    ar: "قفل قناة",
    placeholders: ["{channel}", "{moderator}"],
  },
  {
    value: "unlock",
    en: "Unlock Channel",
    ar: "فتح قناة",
    placeholders: ["{channel}", "{moderator}"],
  },
  {
    value: "nickname",
    en: "Nickname",
    ar: "تغيير الاسم",
    placeholders: ["{member}", "{moderator}", "{old_name}", "{new_name}"],
  },
  {
    value: "welcome",
    en: "Welcome Message",
    ar: "رسالة الترحيب",
    placeholders: [
      "{member}",
      "{username}",
      "{server}",
      "{member_count}",
      "{count}",
      "{account_created}",
      "{joined_at}",
    ],
  },
  {
    value: "automod",
    en: "AutoMod Messages",
    ar: "رسائل الحماية التلقائية",
    placeholders: [
      "{member}",
      "{reason}",
      "{action}",
      "{duration}",
      "{channel}",
      "{count}",
    ],
  },
  {
    value: "log-ban",
    en: "Ban Logs",
    ar: "سجلات الحظر",
    placeholders: ["{member}", "{moderator}", "{reason}"],
  },
  {
    value: "log-timeout",
    en: "Timeout Logs",
    ar: "سجلات الإسكات",
    placeholders: ["{member}", "{moderator}", "{reason}", "{duration}"],
  },
  {
    value: "log-warn",
    en: "Warning Logs",
    ar: "سجلات التحذيرات",
    placeholders: ["{member}", "{moderator}", "{reason}", "{count}"],
  },
  {
    value: "log-clear",
    en: "Clear Logs",
    ar: "سجلات المسح",
    placeholders: ["{amount}", "{moderator}", "{channel}"],
  },
  {
    value: "log-automod",
    en: "AutoMod Logs",
    ar: "سجلات الحماية التلقائية",
    placeholders: ["{member}", "{reason}", "{content}", "{channel}"],
  },
  {
    value: "log-member",
    en: "Member Logs",
    ar: "سجلات الأعضاء",
    placeholders: ["{member}", "{username}", "{member_count}"],
  },
  {
    value: "log-message",
    en: "Message Logs",
    ar: "سجلات الرسائل",
    placeholders: [
      "{member}",
      "{content}",
      "{channel}",
      "{old_content}",
      "{new_content}",
    ],
  },
  {
    value: "log-voice",
    en: "Voice Logs",
    ar: "سجلات الصوت",
    placeholders: ["{member}", "{channel}", "{old_channel}", "{new_channel}"],
  },
  {
    value: "log-ticket",
    en: "Ticket Logs",
    ar: "سجلات التذاكر",
    placeholders: [
      "{server}",
      "{member}",
      "{ticket}",
      "{channel}",
      "{moderator}",
      "{action}",
      "{type}",
    ],
  },
  {
    value: "log-channel",
    en: "Channel Logs",
    ar: "سجلات القنوات",
    placeholders: ["{channel}", "{action}", "{old_value}", "{new_value}"],
  },
  {
    value: "log-nickname",
    en: "Nickname Logs",
    ar: "سجلات الأسماء",
    placeholders: ["{member}", "{moderator}", "{old_name}", "{new_name}"],
  },
  {
    value: "log-role",
    en: "Role Logs",
    ar: "سجلات الرتب",
    placeholders: ["{role}", "{member}", "{moderator}", "{action}"],
  },
  {
    value: "ticket-panel",
    en: "Ticket Panel",
    ar: "لوحة التذاكر",
    placeholders: ["{server}"],
  },
  {
    value: "ticket-open",
    en: "Ticket Opened",
    ar: "فتح تذكرة",
    placeholders: ["{member}", "{ticket}", "{channel}"],
  },
  {
    value: "ticket-services",
    en: "Ticket Services Menu",
    ar: "قائمة خدمات التذاكر",
    placeholders: ["{server}"],
  },
];

export function getEmbedTemplate(
  template: EmbedTemplate,
): EmbedTemplateOption {
  const found = EMBED_TEMPLATES.find(
    (item) => item.value === template,
  );

  if (!found) {
    throw new Error(`Unknown embed template: ${template}`);
  }

  return found;
}
