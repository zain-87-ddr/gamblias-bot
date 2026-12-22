import {
  ChannelType,
  EmbedBuilder,
  type Guild,
  type GuildTextBasedChannel,
  type Message,
} from "discord.js";

import { getGuildLanguageOrDefault } from "../settings/guild-settings.ts";

const CATEGORY_NAMES = [
  "SYSTEM LOGS",
  "LOGS",
  "GAMBLIAS LOGS",
];

const LOG_CHANNEL_NAMES = {
  ban: "ban",
  timeout: "timeout",
  warn: "warn",
  clear: "clear",
  automod: "automod",
  member: "member",
  message: "message",
  voice: "vc",
  ticket: "ticket",
  channel: "channel",
  nickname: "nickname",
  role: "role",
} as const;

type Language = "ar" | "en";

type BilingualText = {
  ar: string;
  en: string;
};

type LogField = {
  name: BilingualText;
  value: string;
  inline?: boolean;
};

function text(language: Language, value: BilingualText): string {
  return value[language];
}

function field(language: Language, value: LogField) {
  return {
    name: text(language, value.name),
    value: value.value.slice(0, 1024),
    inline: value.inline ?? false,
  };
}

async function getLogChannel(
  guild: Guild,
  channelName: string,
): Promise<GuildTextBasedChannel | null> {
  try {
    const channels = await guild.channels.fetch();

    const category = channels.find(
      (channel) =>
        channel?.type === ChannelType.GuildCategory &&
        CATEGORY_NAMES.includes(channel.name),
    );

    if (!category) {
      console.error(
        `[Logs] No log category found in guild ${guild.id}. Run /setup-log-system.`,
      );
      return null;
    }

    const channel = channels.find(
      (item) =>
        item?.type === ChannelType.GuildText &&
        item.name === channelName &&
        item.parentId === category.id,
    );

    if (
      !channel ||
      !channel.isTextBased() ||
      !channel.isSendable()
    ) {
      console.error(
        `[Logs] Log channel "${channelName}" is missing or not sendable in guild ${guild.id}.`,
      );
      return null;
    }

    return channel as GuildTextBasedChannel;
  } catch (error) {
    console.error(
      `[Logs] Failed to get "${channelName}" in guild ${guild.id}:`,
      error,
    );
    return null;
  }
}

async function sendLog(
  guild: Guild,
  channelName: string,
  color: number,
  title: BilingualText,
  fields: LogField[],
): Promise<void> {
  const channel = await getLogChannel(guild, channelName);
  if (!channel) return;

  const language = await getGuildLanguageOrDefault(guild.id);

  const embed = new EmbedBuilder()
    .setColor(color)
    .setTitle(text(language, title))
    .addFields(fields.map((item) => field(language, item)))
    .setFooter({
      text: `${guild.name} System`,
    })
    .setTimestamp();

  await channel.send({ embeds: [embed] });
}

const LABELS = {
  member: { ar: "👤 العضو", en: "👤 Member" },
  moderator: { ar: "🛡️ بواسطة", en: "🛡️ Moderator" },
  id: { ar: "🆔 المعرّف", en: "🆔 ID" },
  reason: { ar: "📝 السبب", en: "📝 Reason" },
  duration: { ar: "⏳ المدة", en: "⏳ Duration" },
  warnings: { ar: "🔢 التحذيرات", en: "🔢 Warnings" },
  action: { ar: "⚡ الإجراء", en: "⚡ Action" },
  details: { ar: "📝 التفاصيل", en: "📝 Details" },
  channel: { ar: "📍 القناة", en: "📍 Channel" },
  count: { ar: "👥 عدد الأعضاء", en: "👥 Member count" },
  created: { ar: "📅 تاريخ إنشاء الحساب", en: "📅 Account created" },
  ticket: { ar: "🎫 التذكرة", en: "🎫 Ticket" },
  old: { ar: "📄 قبل التعديل", en: "📄 Before" },
  new: { ar: "📝 بعد التعديل", en: "📝 After" },
  messages: { ar: "🗑️ عدد الرسائل", en: "🗑️ Deleted messages" },
  system: { ar: "🤖 النظام", en: "🤖 System" },
  voice: { ar: "🎙️ القناة الصوتية", en: "🎙️ Voice channel" },
  from: { ar: "📤 من", en: "📤 From" },
  to: { ar: "📥 إلى", en: "📥 To" },
  role: { ar: "🎭 الرتبة", en: "🎭 Role" },
} satisfies Record<string, BilingualText>;

/* =========================
   Ban
========================= */

export async function sendBanLog(
  guild: Guild,
  memberName: string,
  memberMention: string,
  memberId: string,
  moderatorMention: string,
  reason: string,
) {
  await sendLog(guild, LOG_CHANNEL_NAMES.ban, 0xef4444, {
    ar: "🔨 تم حظر عضو",
    en: "🔨 Member Banned",
  }, [
    { name: LABELS.member, value: `${memberMention}\n${memberName}`, inline: true },
    { name: LABELS.moderator, value: moderatorMention, inline: true },
    { name: LABELS.id, value: `\`${memberId}\`` },
    { name: LABELS.reason, value: reason },
  ]);
}

/* =========================
   Timeout
========================= */

export async function sendTimeoutLog(
  guild: Guild,
  memberName: string,
  memberMention: string,
  memberId: string,
  moderatorMention: string,
  durationLabel: string,
  reason: string,
) {
  await sendLog(guild, LOG_CHANNEL_NAMES.timeout, 0x5865f2, {
    ar: "⏱️ تم إعطاء تايم أوت",
    en: "⏱️ Member Timed Out",
  }, [
    { name: LABELS.member, value: `${memberMention}\n${memberName}`, inline: true },
    { name: LABELS.moderator, value: moderatorMention, inline: true },
    { name: LABELS.duration, value: durationLabel, inline: true },
    { name: LABELS.id, value: `\`${memberId}\`` },
    { name: LABELS.reason, value: reason },
  ]);
}

/* =========================
   Warn
========================= */

export async function sendWarnLog(
  guild: Guild,
  memberName: string,
  memberMention: string,
  memberId: string,
  moderatorMention: string,
  reason: string,
  warningCount: number,
) {
  await sendLog(guild, LOG_CHANNEL_NAMES.warn, 0xf59e0b, {
    ar: "⚠️ تم تحذير عضو",
    en: "⚠️ Member Warned",
  }, [
    { name: LABELS.member, value: `${memberMention}\n${memberName}`, inline: true },
    { name: LABELS.moderator, value: moderatorMention, inline: true },
    { name: LABELS.warnings, value: `${warningCount}/3`, inline: true },
    { name: LABELS.id, value: `\`${memberId}\`` },
    { name: LABELS.reason, value: reason },
  ]);
}

export async function sendMaxWarningLog(
  guild: Guild,
  memberName: string,
  memberMention: string,
  memberId: string,
  moderatorMention: string,
) {
  const language = await getGuildLanguageOrDefault(guild.id);

  await sendLog(guild, LOG_CHANNEL_NAMES.warn, 0xef4444, {
    ar: "🚨 تم الوصول إلى الحد الأقصى للتحذيرات",
    en: "🚨 Maximum Warnings Reached",
  }, [
    { name: LABELS.member, value: `${memberMention}\n${memberName}`, inline: true },
    { name: LABELS.moderator, value: moderatorMention, inline: true },
    { name: LABELS.warnings, value: "3/3", inline: true },
    { name: LABELS.id, value: `\`${memberId}\`` },
    {
      name: LABELS.action,
      value: language === "ar"
        ? "كتم لمدة 30 دقيقة"
        : "Muted for 30 minutes",
    },
  ]);
}

/* =========================
   Clear
========================= */

export async function sendClearLog(
  guild: Guild,
  moderatorMention: string,
  deletedCount: number,
  channelMention: string,
  targetMemberMention?: string,
) {
  const fields: LogField[] = [
    { name: LABELS.moderator, value: moderatorMention, inline: true },
    { name: LABELS.messages, value: `\`${deletedCount}\``, inline: true },
    { name: LABELS.channel, value: channelMention, inline: true },
  ];

  if (targetMemberMention) {
    fields.push({
      name: LABELS.member,
      value: targetMemberMention,
      inline: true,
    });
  }

  await sendLog(guild, LOG_CHANNEL_NAMES.clear, 0x5865f2, {
    ar: "🧹 تم تنظيف المحادثة",
    en: "🧹 Messages Cleared",
  }, fields);
}

/* =========================
   AutoMod
========================= */

export async function sendAutoModLog(
  guild: Guild,
  memberMention: string,
  system: string,
  action: string,
  details: string,
  channelMention: string,
) {
  await sendLog(guild, LOG_CHANNEL_NAMES.automod, 0x8b5cf6, {
    ar: "🤖 AutoMod — تم اتخاذ إجراء",
    en: "🤖 AutoMod — Action Taken",
  }, [
    { name: LABELS.member, value: memberMention, inline: true },
    { name: LABELS.system, value: system, inline: true },
    { name: LABELS.action, value: action, inline: true },
    { name: LABELS.details, value: details },
    { name: LABELS.channel, value: channelMention, inline: true },
  ]);
}

/* =========================
   Member
========================= */

export async function sendMemberJoinLog(
  guild: Guild,
  memberName: string,
  memberMention: string,
  memberId: string,
  accountCreatedAt: Date,
  memberCount: number,
) {
  await sendLog(guild, LOG_CHANNEL_NAMES.member, 0x22c55e, {
    ar: "🟢 انضم عضو جديد",
    en: "🟢 New Member Joined",
  }, [
    { name: LABELS.member, value: `${memberMention}\n${memberName}`, inline: true },
    { name: LABELS.id, value: `\`${memberId}\``, inline: true },
    {
      name: LABELS.created,
      value: `<t:${Math.floor(accountCreatedAt.getTime() / 1000)}:F>`,
    },
    { name: LABELS.count, value: `\`${memberCount}\``, inline: true },
  ]);
}

export async function sendMemberLeaveLog(
  guild: Guild,
  memberName: string,
  memberId: string,
  memberCount: number,
) {
  await sendLog(guild, LOG_CHANNEL_NAMES.member, 0xef4444, {
    ar: "🔴 غادر عضو السيرفر",
    en: "🔴 Member Left",
  }, [
    { name: LABELS.member, value: memberName, inline: true },
    { name: LABELS.id, value: `\`${memberId}\``, inline: true },
    { name: LABELS.count, value: `\`${memberCount}\``, inline: true },
  ]);
}

/* =========================
   Message
========================= */

export async function sendMessageDeleteLog(
  guild: Guild,
  message: Message,
) {
  const language = await getGuildLanguageOrDefault(guild.id);

  const content = message.content.trim() ||
    (language === "ar" ? "لا يوجد محتوى نصي" : "No text content");

  await sendLog(guild, LOG_CHANNEL_NAMES.message, 0xef4444, {
    ar: "🗑️ تم حذف رسالة",
    en: "🗑️ Message Deleted",
  }, [
    { name: LABELS.member, value: `${message.author}\n${message.author.username}`, inline: true },
    { name: LABELS.channel, value: message.channel.toString(), inline: true },
    {
      name: { ar: "🆔 معرّف الرسالة", en: "🆔 Message ID" },
      value: `\`${message.id}\``,
    },
    {
      name: { ar: "💬 محتوى الرسالة", en: "💬 Message Content" },
      value: content,
    },
  ]);
}

export async function sendMessageEditLog(
  guild: Guild,
  oldMessage: Message,
  newMessage: Message,
) {
  const language = await getGuildLanguageOrDefault(guild.id);
  const fallback = language === "ar"
    ? "لا يوجد محتوى نصي"
    : "No text content";

  await sendLog(guild, LOG_CHANNEL_NAMES.message, 0xf59e0b, {
    ar: "✏️ تم تعديل رسالة",
    en: "✏️ Message Edited",
  }, [
    { name: LABELS.member, value: `${newMessage.author}\n${newMessage.author.username}`, inline: true },
    { name: LABELS.channel, value: newMessage.channel.toString(), inline: true },
    {
      name: { ar: "🆔 معرّف الرسالة", en: "🆔 Message ID" },
      value: `\`${newMessage.id}\``,
    },
    { name: LABELS.old, value: oldMessage.content.trim() || fallback },
    { name: LABELS.new, value: newMessage.content.trim() || fallback },
  ]);
}

/* =========================
   Voice
========================= */

export async function sendVoiceJoinLog(
  guild: Guild,
  memberMention: string,
  memberId: string,
  channelName: string,
) {
  await sendLog(guild, LOG_CHANNEL_NAMES.voice, 0x22c55e, {
    ar: "🟢 دخل عضو إلى Voice",
    en: "🟢 Member Joined Voice",
  }, [
    { name: LABELS.member, value: memberMention, inline: true },
    { name: LABELS.id, value: `\`${memberId}\``, inline: true },
    { name: LABELS.voice, value: channelName },
  ]);
}

export async function sendVoiceLeaveLog(
  guild: Guild,
  memberMention: string,
  memberId: string,
  channelName: string,
) {
  await sendLog(guild, LOG_CHANNEL_NAMES.voice, 0xef4444, {
    ar: "🔴 خرج عضو من Voice",
    en: "🔴 Member Left Voice",
  }, [
    { name: LABELS.member, value: memberMention, inline: true },
    { name: LABELS.id, value: `\`${memberId}\``, inline: true },
    { name: LABELS.voice, value: channelName },
  ]);
}

export async function sendVoiceMoveLog(
  guild: Guild,
  memberMention: string,
  memberId: string,
  oldChannelName: string,
  newChannelName: string,
) {
  await sendLog(guild, LOG_CHANNEL_NAMES.voice, 0xf59e0b, {
    ar: "🔄 تم نقل عضو في Voice",
    en: "🔄 Member Moved in Voice",
  }, [
    { name: LABELS.member, value: memberMention, inline: true },
    { name: LABELS.id, value: `\`${memberId}\``, inline: true },
    { name: LABELS.from, value: oldChannelName, inline: true },
    { name: LABELS.to, value: newChannelName, inline: true },
  ]);
}

export async function sendVoiceDisconnectLog(
  guild: Guild,
  memberMention: string,
  memberId: string,
  channelName: string,
) {
  await sendLog(guild, LOG_CHANNEL_NAMES.voice, 0xef4444, {
    ar: "🔌 تم فصل عضو من Voice",
    en: "🔌 Member Disconnected from Voice",
  }, [
    { name: LABELS.member, value: memberMention, inline: true },
    { name: LABELS.id, value: `\`${memberId}\``, inline: true },
    { name: LABELS.voice, value: channelName },
  ]);
}

/* =========================
   Ticket
========================= */

export async function sendTicketLog(
  guild: Guild,
  action: string,
  ticketChannel: string,
  userMention?: string,
  moderatorMention?: string,
  details?: string,
) {
  const fields: LogField[] = [
    { name: LABELS.ticket, value: ticketChannel, inline: true },
  ];

  if (userMention) {
    fields.push({
      name: LABELS.member,
      value: userMention,
      inline: true,
    });
  }

  if (moderatorMention) {
    fields.push({
      name: LABELS.moderator,
      value: moderatorMention,
      inline: true,
    });
  }

  if (details) {
    fields.push({
      name: LABELS.details,
      value: details,
    });
  }

  await sendLog(guild, LOG_CHANNEL_NAMES.ticket, 0x5865f2, {
    ar: `🎫 ${action}`,
    en: `🎫 ${action}`,
  }, fields);
}

/* =========================
   Channel
========================= */

export async function sendChannelLog(
  guild: Guild,
  action: string,
  channelMention: string,
  oldValue?: string,
  newValue?: string,
  moderatorMention?: string,
) {
  const fields: LogField[] = [
    { name: LABELS.channel, value: channelMention, inline: true },
  ];

  if (oldValue !== undefined) {
    fields.push({ name: LABELS.old, value: oldValue });
  }

  if (newValue !== undefined) {
    fields.push({ name: LABELS.new, value: newValue });
  }

  if (moderatorMention) {
    fields.push({ name: LABELS.moderator, value: moderatorMention });
  }

  await sendLog(guild, LOG_CHANNEL_NAMES.channel, 0x5865f2, {
    ar: `📢 ${action}`,
    en: `📢 ${action}`,
  }, fields);
}

/* =========================
   Nickname
========================= */

export async function sendNicknameLog(
  guild: Guild,
  memberMention: string,
  oldNickname: string,
  newNickname: string,
  moderatorMention?: string,
) {
  const fields: LogField[] = [
    { name: LABELS.member, value: memberMention, inline: true },
    { name: LABELS.old, value: oldNickname, inline: true },
    { name: LABELS.new, value: newNickname, inline: true },
  ];

  if (moderatorMention) {
    fields.push({
      name: LABELS.moderator,
      value: moderatorMention,
    });
  }

  await sendLog(guild, LOG_CHANNEL_NAMES.nickname, 0x5865f2, {
    ar: "✏️ تم تغيير الاسم المستعار",
    en: "✏️ Nickname Changed",
  }, fields);
}

/* =========================
   Role
========================= */

export async function sendRoleLog(
  guild: Guild,
  action: string,
  roleMention: string,
  memberMention?: string,
  moderatorMention?: string,
  oldValue?: string,
  newValue?: string,
) {
  const fields: LogField[] = [
    { name: LABELS.role, value: roleMention, inline: true },
  ];

  if (memberMention) {
    fields.push({
      name: LABELS.member,
      value: memberMention,
      inline: true,
    });
  }

  if (moderatorMention) {
    fields.push({
      name: LABELS.moderator,
      value: moderatorMention,
      inline: true,
    });
  }

  if (oldValue !== undefined) {
    fields.push({
      name: LABELS.old,
      value: oldValue,
      inline: true,
    });
  }

  if (newValue !== undefined) {
    fields.push({
      name: LABELS.new,
      value: newValue,
      inline: true,
    });
  }

  await sendLog(guild, LOG_CHANNEL_NAMES.role, 0x5865f2, {
    ar: `🎭 ${action}`,
    en: `🎭 ${action}`,
  }, fields);
}
