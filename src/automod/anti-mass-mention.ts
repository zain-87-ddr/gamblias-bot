import {
  EmbedBuilder,
  Events,
  PermissionFlagsBits,
  type Client,
  type GuildMember,
  type Message,
} from "discord.js";

import { MASS_MENTION_THRESHOLD } from "./mass-mention-config.js";
import { sendAutoModLog } from "../logs/index.ts";
import { getGuildTextLanguage } from "../i18n/runtime.ts";
import { applyEmbedStyle } from "../embeds/store.ts";

const MASS_MENTION_TIMEOUT_MS = 10 * 60 * 1000;
const messagesBeingHandled = new Set<string>();

async function massMentionEmbed(
  member: GuildMember,
  mentionCount: number,
) {
  const language = await getGuildTextLanguage(member.guild.id);

  const reason =
    language === "ar"
      ? "عمل منشن لعدد كبير من الأعضاء"
      : "Mentioning too many members";

  const duration =
    language === "ar" ? "10 دقائق" : "10 minutes";

  const embed = new EmbedBuilder()
    .setColor(0xef4444)
    .setTitle(
      language === "ar"
        ? "🚨 تم إعطاء تايم أوت بسبب المنشنات"
        : "🚨 Timeout Issued for Mass Mentions",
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
      {
        name: language === "ar" ? "🔢 عدد المنشنات" : "🔢 Mention Count",
        value: String(mentionCount),
        inline: true,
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
      count: mentionCount,
    },
  );
}

async function handleMassMention(message: Message) {
  if (
    !message.guild ||
    !message.member ||
    message.author.bot ||
    messagesBeingHandled.has(message.id)
  ) {
    return;
  }

  const uniqueMentionCount = new Set(
    message.mentions.users.keys(),
  ).size;

  if (uniqueMentionCount < MASS_MENTION_THRESHOLD) return;

  messagesBeingHandled.add(message.id);

  try {
    if (
      message.member.id === message.guild.ownerId ||
      message.member.id === message.client.user?.id
    ) {
      return;
    }

    const botMember =
      message.guild.members.me ??
      (await message.guild.members.fetchMe());

    if (
      !botMember.permissions.has(PermissionFlagsBits.ModerateMembers) ||
      botMember.roles.highest.comparePositionTo(
        message.member.roles.highest,
      ) <= 0
    ) {
      return;
    }

    const guildChannel = message.guild.channels.cache.get(
      message.channel.id,
    );

    if (
      guildChannel &&
      botMember
        .permissionsIn(guildChannel)
        .has(PermissionFlagsBits.ManageMessages)
    ) {
      try {
        await message.delete();
      } catch {
        // Continue with the timeout if deletion fails.
      }
    }

    const language = await getGuildTextLanguage(message.guild.id);
    const reason =
      language === "ar"
        ? "عمل منشن لعدد كبير من الأعضاء"
        : "Mentioning too many members";

    await message.member.timeout(MASS_MENTION_TIMEOUT_MS, reason);

    await sendAutoModLog(
      message.guild,
      message.member.toString(),
      "Anti-Mass-Mention",
      language === "ar" ? "⏱️ تايم أوت" : "⏱️ Timeout",
      language === "ar"
        ? `منشنات جماعية — العدد: ${uniqueMentionCount} — المدة: 10 دقائق`
        : `Mass mentions — Count: ${uniqueMentionCount} — Duration: 10 minutes`,
      message.channel.toString(),
    );

    if (!message.channel.isSendable()) return;

    await message.channel.send({
      embeds: [
        await massMentionEmbed(
          message.member,
          uniqueMentionCount,
        ),
      ],
    });
  } finally {
    messagesBeingHandled.delete(message.id);
  }
}

export function registerAntiMassMention(client: Client) {
  client.on(Events.MessageCreate, async (message) => {
    try {
      await handleMassMention(message);
    } catch (error) {
      console.error("Anti-mass mention system error:", error);
    }
  });
}
