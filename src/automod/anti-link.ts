import {
  EmbedBuilder,
  Events,
  PermissionFlagsBits,
  type Client,
  type Message,
} from "discord.js";

import { ALLOWED_LINK_DOMAINS } from "./allowed-domains.js";
import { sendAutoModLog } from "../logs/index.ts";
import { getGuildTextLanguage } from "../i18n/runtime.ts";
import { applyEmbedStyle } from "../embeds/store.ts";

const LINK_PATTERN = /https?:\/\/[^\s<>()]+/gi;

function normalizeHostname(hostname: string) {
  return hostname.toLowerCase().replace(/^www\./, "");
}

function isAllowedDomain(hostname: string) {
  const normalizedHostname = normalizeHostname(hostname);

  return ALLOWED_LINK_DOMAINS.some((domain) => {
    const normalizedDomain = normalizeHostname(domain);

    return (
      normalizedHostname === normalizedDomain ||
      normalizedHostname.endsWith(`.${normalizedDomain}`)
    );
  });
}

function hasBlockedLink(content: string) {
  return [...content.matchAll(LINK_PATTERN)].some((match) => {
    const candidate = match[0].replace(/[.,!?;:]+$/, "");

    try {
      return !isAllowedDomain(new URL(candidate).hostname);
    } catch {
      return true;
    }
  });
}

async function createLinkEmbed(message: Message) {
  const language = await getGuildTextLanguage(message.guild!.id);

  const reason =
    language === "ar"
      ? "إرسال روابط غير مسموح بها"
      : "Posting a link that is not allowed";

  const embed = new EmbedBuilder()
    .setColor(0xf59e0b)
    .setTitle(
      language === "ar"
        ? "🔗 تم حذف الرسالة"
        : "🔗 Message Deleted",
    )
    .addFields(
      {
        name: language === "ar" ? "👤 العضو" : "👤 Member",
        value: message.author.toString(),
        inline: true,
      },
      {
        name: language === "ar" ? "📝 السبب" : "📝 Reason",
        value: reason,
        inline: false,
      },
    )
    .setThumbnail(
      message.author.displayAvatarURL({
        extension: "png",
        size: 256,
      }),
    )
    .setTimestamp();

  return applyEmbedStyle(
    message.guild!.id,
    "automod",
    embed,
    {
      member: message.author.toString(),
      reason,
      action: language === "ar" ? "حذف الرسالة" : "Message Deleted",
      channel: message.channel.toString(),
      count: 1,
    },
  );
}

async function handleLink(message: Message) {
  if (
    !message.guild ||
    message.author.bot ||
    !hasBlockedLink(message.content)
  ) {
    return;
  }

  const language = await getGuildTextLanguage(message.guild.id);
  const botMember =
    message.guild.members.me ??
    (await message.guild.members.fetchMe());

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
      // Continue with the warning if deletion is not permitted.
    }
  }

  await sendAutoModLog(
    message.guild,
    message.author.toString(),
    "Anti-Link",
    language === "ar" ? "🗑️ حذف الرسالة" : "🗑️ Message Deleted",
    language === "ar"
      ? "إرسال رابط غير مسموح به"
      : "Posting a disallowed link",
    message.channel.toString(),
  );

  if (!message.channel.isSendable()) return;

  await message.channel.send({
    embeds: [await createLinkEmbed(message)],
  });
}

export function registerAntiLink(client: Client) {
  client.on(Events.MessageCreate, async (message) => {
    try {
      await handleLink(message);
    } catch (error) {
      console.error("Anti-link system error:", error);
    }
  });
}
