import { EmbedBuilder } from "discord.js";
import type { GuildLanguage } from "../settings/guild-settings.ts";

const ENGLISH_TEXT: Record<string, string> = {
  "⚠️ تم تحذيرك": "⚠️ You have been warned",
  "👤 العضو": "👤 Member",
  "🛡️ بواسطة": "🛡️ Moderator",
  "📝 السبب": "📝 Reason",
  "🔢 عدد التحذيرات": "🔢 Warning count",
  "يرجى الالتزام بقوانين السيرفر لتجنب الإجراءات القادمة.": "Please follow the server rules to avoid further action.",
  "🚨 تم الوصول إلى الحد الأقصى من التحذيرات": "🚨 Maximum warning limit reached",
  "🔢 التحذيرات": "🔢 Warnings",
  "⏳ الإجراء": "⏳ Action",
  "تايم أوت لمدة 30 دقيقة": "30-minute timeout",
  "لم يتم العثور على العضو المذكور في السيرفر.": "The mentioned member could not be found in this server.",
  "لم يتم العثور على العضو صاحب الرسالة التي تم الرد عليها.": "The author of the replied-to message could not be found in this server.",
  "❌ مش مسموح لك تستخدم Permission **Warn**.": "❌ You do not have permission to use **Warn**.",
  "يرجى الرد على رسالة العضو أو ذكره بعد الأمر.": "Reply to the member’s message or mention them after the command.",
  "يرجى كتابة سبب التحذير.": "Please provide a reason for the warning.",
  "🚫 لا يمكنك تحذير شخص رتبته أعلى منك أو مساوية لرتبتك.": "🚫 You cannot warn someone whose role is equal to or higher than yours.",
  "لا يستطيع البوت اتخاذ إجراء على هذا العضو بسبب الصلاحيات.": "The bot cannot take action against this member because of its permissions.",
  "لا يمكن إرسال رسائل التحذير في هذه القناة.": "Warning messages cannot be sent in this channel.",
  "الوصول إلى ثلاثة تحذيرات": "Reached three warnings",
  "حدث خطأ أثناء تنفيذ التحذير. يرجى المحاولة مرة أخرى.": "An error occurred while issuing the warning. Please try again.",
  "⏱️ تم إعطاء تايم أوت": "⏱️ Timeout issued",
  "⏳ المدة": "⏳ Duration",
  "دقيقة واحدة": "1 minute",
  "ساعة واحدة": "1 hour",
  "يوم واحد": "1 day",
  "5 دقائق": "5 minutes",
  "❌ مش مسموح لك تستخدم Permission **Timeout**.": "❌ You do not have permission to use **Timeout**.",
  "⏱️ مدة التايم غير صالحة. استخدم مدة مثل 5m أو 10m أو 30m أو 1h أو 1d، وبحد أقصى 28 يومًا.": "⏱️ Invalid timeout duration. Use a value such as 5m, 10m, 30m, 1h, or 1d (maximum 28 days).",
  "يرجى كتابة سبب التايم.": "Please provide a reason for the timeout.",
  "🚫 لا يمكنك عمل تايم لشخص رتبته أعلى منك أو مساوية لرتبتك.": "🚫 You cannot timeout someone whose role is equal to or higher than yours.",
  "لا يستطيع البوت عمل تايم لهذا العضو بسبب الصلاحيات.": "The bot cannot timeout this member because of its permissions.",
  "لا يمكن إرسال رسالة التايم في هذه القناة.": "Timeout messages cannot be sent in this channel.",
  "حدث خطأ أثناء تنفيذ التايم. يرجى المحاولة مرة أخرى.": "An error occurred while applying the timeout. Please try again.",
  "🔨 تم حظر العضو": "🔨 Member banned",
  "🔓 تم إلغاء حظر العضو": "🔓 Member unbanned",
  "❌ مش مسموح لك تستخدم Permission **Ban**.": "❌ You do not have permission to use **Ban**.",
  "⚠️ يجب كتابة سبب البان\n\n📝 مثال:\nبان @member السبب": "⚠️ You must provide a ban reason.\n\n📝 Example:\nban @member reason",
  "🚫 لا يمكنك عمل بان لشخص رتبته أعلى منك أو مساوية لرتبتك.": "🚫 You cannot ban someone whose role is equal to or higher than yours.",
  "لا يستطيع البوت تنفيذ البان على هذا العضو بسبب الصلاحيات.": "The bot cannot ban this member because of its permissions.",
  "لا يمكن إرسال رسالة البان في هذه القناة.": "Ban messages cannot be sent in this channel.",
  "❌ مش مسموح لك تستخدم Permission **Unban**.": "❌ You do not have permission to use **Unban**.",
  "⚠️ يجب كتابة معرف المستخدم.\n\n📝 مثال:\nانبان USER_ID": "⚠️ You must provide a user ID.\n\n📝 Example:\nunban USER_ID",
  "⚠️ معرف المستخدم غير صالح. يرجى إدخال Discord ID صحيح.": "⚠️ Invalid user ID. Enter a valid Discord ID.",
  "لا يستطيع البوت إلغاء البان بسبب عدم امتلاكه صلاحية **Ban Members**.": "The bot cannot unban users because it lacks **Ban Members** permission.",
  "لا يمكن إرسال رسالة إلغاء البان في هذه القناة.": "Unban messages cannot be sent in this channel.",
  "ℹ️ العضو غير محظور حاليًا.": "ℹ️ This user is not currently banned.",
  "إلغاء الحظر": "Unban",
  "إلغاء البان": "Unban",
  "حدث خطأ أثناء تنفيذ البان. يرجى المحاولة مرة أخرى.": "An error occurred while banning the member. Please try again.",
  "حدث خطأ أثناء تنفيذ إلغاء البان. يرجى المحاولة مرة أخرى.": "An error occurred while unbanning the member. Please try again.",
  "⚠️ تم إزالة تحذير": "⚠️ Warning removed",
  "📊 التحذيرات الحالية": "📊 Current warnings",
  "ℹ️ لا يوجد تحذيرات لإزالتها": "ℹ️ No warnings to remove",
  "🔓 تم إزالة التايم أوت": "🔓 Timeout removed",
  "ℹ️ لا يوجد تايم أوت لإزالته": "ℹ️ No timeout to remove",
  "🚫 لا يمكنك إزالة تحذير من شخص رتبته أعلى منك أو مساوية لرتبتك.": "🚫 You cannot remove a warning from someone whose role is equal to or higher than yours.",
  "🚫 لا يمكنك إزالة التايم من شخص رتبته أعلى منك أو مساوية لرتبتك.": "🚫 You cannot remove a timeout from someone whose role is equal to or higher than yours.",
  "❌ مش مسموح لك تستخدم Permission **Unwarn**.": "❌ You do not have permission to use **Unwarn**.",
  "تم إزالة تحذير.": "Warning removed.",
  "لا يمكن إرسال رسالة إزالة التحذير في هذه القناة.": "Warning removal messages cannot be sent in this channel.",
  "❌ مش مسموح لك تستخدم Permission **Untimeout**.": "❌ You do not have permission to use **Untimeout**.",
  "لا يمكن إرسال رسالة إزالة التايم في هذه القناة.": "Timeout removal messages cannot be sent in this channel.",
  "إزالة التايم أوت": "Remove timeout",
  "حدث خطأ أثناء تنفيذ إزالة التحذير. يرجى المحاولة مرة أخرى.": "An error occurred while removing the warning. Please try again.",
  "حدث خطأ أثناء تنفيذ إزالة التايم. يرجى المحاولة مرة أخرى.": "An error occurred while removing the timeout. Please try again."
};

export function localizeModerationText(
  text: string,
  language: GuildLanguage,
): string {
  return language === "ar" ? text : (ENGLISH_TEXT[text] ?? text);
}

export function localizeModerationEmbed(
  embed: EmbedBuilder,
  language: GuildLanguage,
): EmbedBuilder {
  if (language === "ar") return embed;

  if (embed.data.title) {
    embed.setTitle(localizeModerationText(embed.data.title, language));
  }
  if (embed.data.description) {
    embed.setDescription(localizeModerationText(embed.data.description, language));
  }
  if (embed.data.fields) {
    embed.setFields(embed.data.fields.map((field) => ({
      name: localizeModerationText(field.name, language),
      value: localizeModerationText(field.value, language),
      inline: field.inline,
    })));
  }

  return embed;
}
