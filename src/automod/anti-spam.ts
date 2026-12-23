import {
  EmbedBuilder,
  Events,
  PermissionFlagsBits,
  type Client,
  type GuildMember,
  type Message,
} from "discord.js";

import {
  initializeSpamStore,
  recordSpamMessage,
  type SpamMessageRecord,
} from "./spam-store.js";

import { sendAutoModLog } from "../logs/index.ts";
import { getGuildTextLanguage } from "../i18n/runtime.ts";
import { applyEmbedStyle } from "../embeds/store.ts";

const SPAM_TIMEOUT_MS = 10 * 60 * 1000;

async function spamEmbed(member: GuildMember) {
  const language = await getGuildTextLanguage(member.guild.id);

  const reason =
    language === "ar"
      ? "إرسال رسائل بشكل متكرر"
      : "Sending messages repeatedly";

  const duration =
    language === "ar" ? "10 دقائق" : "10 minutes";

  const embed = new EmbedBuilder()
    .setColor(0xef4444)
    .setTitle(
      language === "ar"
        ? "🚨 تم إعطاء تايم أوت بسبب السبام"
        : "🚨 Timeout Issued for Spam",
    )
    .addFields(
      {
        name: language === "ar" ? "👤 العضو" : "👤 Member",
        value: member.toString(),
        inline: true,
      },
      {
        name: language === "ar" ? "🛡️ الإجراء" : "🛡️ Action",
        value: language === "ar" ? "تايم أوت" : "Timeout",
        inline: true,
      },
      {
        name: language === "ar" ? "⏳ المدة" : "⏳ Duration",
        value: duration,
        inline: true,
      },
      {
        name: language === "ar" ? "📝 السبب" : "📝 Reason",
        value: reason,
        inline: false,
      },
    )
    .setThumbnail(
      member.displayAvatarURL({
        extension: "png",
        size: 256,
      }),
    )
    .setTimestamp();

  return applyEmbedStyle(
    member.guild.id,
    "automod",
    embed,
    {
      member: member.toString(),
      reason,
      action: language === "ar" ? "تايم أوت" : "Timeout",
      duration,
      count: 1,
    },
  );
}

async function deleteSpamMessages(
  message: Message,
  records: SpamMessageRecord[],
) {
  for (const record of records) {
    try {
      if (record.messageId === message.id) {
        await message.delete();
        continue;
      }

      const channel = await message.client.channels.fetch(
        record.channelId,
      );

      if (!channel?.isTextBased() || !("messages" in channel)) {
        continue;
      }

      const spamMessage = await channel.messages.fetch(
        record.messageId,
      );

      await spamMessage.delete();
    } catch {
      // Deletion is best effort; timeout handling continues.
    }
  }
}

async function handleSpam(message: Message) {
  if (
    !message.guild ||
    !message.member ||
    message.author.bot
  ) {
    return;
  }

  const botMember =
    message.guild.members.me ??
    (await message.guild.members.fetchMe());

  if (
    message.member.id === message.guild.ownerId ||
    message.member.permissions.has(PermissionFlagsBits.ModerateMembers) ||
    !botMember.permissions.has(PermissionFlagsBits.ModerateMembers) ||
    botMember.roles.highest.comparePositionTo(
      message.member.roles.highest,
    ) <= 0
  ) {
    return;
  }

  const detection = await recordSpamMessage(
    message.guild.id,
    message.member.id,
    {
      channelId: message.channel.id,
      messageId: message.id,
      sentAt: Date.now(),
    },
  );

  if (!detection.triggered) return;

  const guildChannel = message.guild.channels.cache.get(
    message.channel.id,
  );

  if (
    guildChannel &&
    botMember
      .permissionsIn(guildChannel)
      .has(PermissionFlagsBits.ManageMessages)
  ) {
    await deleteSpamMessages(message, detection.messages);
  }

  const language = await getGuildTextLanguage(message.guild.id);
  const reason =
    language === "ar"
      ? "إرسال رسائل بشكل متكرر"
      : "Sending messages repeatedly";

  await message.member.timeout(SPAM_TIMEOUT_MS, reason);

  await sendAutoModLog(
    message.guild,
    message.member.toString(),
    "Anti-Spam",
    language === "ar" ? "⏱️ تايم أوت" : "⏱️ Timeout",
    language === "ar"
      ? "إرسال رسائل بشكل متكرر — المدة: 10 دقائق"
      : "Repeated messages — Duration: 10 minutes",
    message.channel.toString(),
  );

  if (!message.channel.isSendable()) return;

  await message.channel.send({
    embeds: [await spamEmbed(message.member)],
  });
}

export function registerAntiSpam(client: Client) {
  void initializeSpamStore().catch((error) => {
    console.error("Could not initialize spam store:", error);
  });

  client.on(Events.MessageCreate, async (message) => {
    try {
      await handleSpam(message);
    } catch (error) {
      console.error("Anti-spam system error:", error);
    }
  });
}
