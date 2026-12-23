
import {
  EmbedBuilder,
  Events,
  PermissionFlagsBits,
  type Client,
  type Message,
} from "discord.js";

import { sendClearLog } from "../logs/index.ts";
import { hasBotPermission } from "../permissions/permissions.ts";
import { applyEmbedStyle } from "../embeds/store.ts";
import { getGuildTextLanguage } from "../i18n/runtime.ts";
import { getLocalizedCommandRemainder } from "../i18n/command-names.ts";

const DEFAULT_AMOUNT = 5;
const MAX_AMOUNT = 200;
const CONFIRMATION_DELETE_MS = 10_000;

async function handleClear(message: Message) {
  if (!message.guild || message.author.bot || !message.member) return;

  const guild = message.guild;

  const input = await getLocalizedCommandRemainder(
    guild.id,
    message.content,
    ".مسح",
    ".clear",
  );

  if (input === null) return;

  const language = await getGuildTextLanguage(guild.id);
  const t = (ar: string, en: string) => language === "ar" ? ar : en;

  if (
    !hasBotPermission(
      guild.id,
      message.member,
      "moderation.clear",
    )
  ) {
    await message.reply({
      content: t(
        "مش مسموح لك تستخدم Permission **Clear**.",
        "You are not allowed to use the **Clear** permission.",
      ),
    });
    return;
  }

  const botMember =
    guild.members.me ?? await guild.members.fetchMe();

  if (!botMember.permissions.has(PermissionFlagsBits.ManageMessages)) {
    await message.reply({
      content: t(
        "البوت محتاج صلاحية **Manage Messages**.",
        "The bot needs **Manage Messages** permission.",
      ),
    });
    return;
  }

  let amount = DEFAULT_AMOUNT;

  if (input.trim()) {
    const parsedAmount = Number(input.trim());

    if (
      !Number.isInteger(parsedAmount) ||
      parsedAmount < 1 ||
      parsedAmount > MAX_AMOUNT
    ) {
      await message.reply({
        content: t(
          `اكتب رقم صحيح من 1 إلى ${MAX_AMOUNT}.`,
          `Enter a valid number between 1 and ${MAX_AMOUNT}.`,
        ),
      });
      return;
    }

    amount = parsedAmount;
  }

  const channel = message.channel;

  if (!channel.isTextBased() || !("messages" in channel)) {
    await message.reply({
      content: t(
        "الأمر ده مش متاح في القناة دي.",
        "This command is not available in this channel.",
      ),
    });
    return;
  }

  let targetUserId: string | undefined;
  let targetUserMention: string | undefined;

  // Fetch the replied-to message before deleting the command message.
  if (message.reference?.messageId) {
    try {
      const referencedMessage = await message.fetchReference();
      targetUserId = referencedMessage.author.id;
      targetUserMention = referencedMessage.author.toString();
    } catch {
      await message.reply({
        content: t(
          "مش قادر أوصل للرسالة اللي عملت عليها Reply.",
          "Could not find the message you replied to.",
        ),
      });
      return;
    }
  }

  let deleted = 0;

  await message.delete().catch(() => {});

  if (targetUserId) {
    let lastMessageId: string | undefined;

    while (deleted < amount) {
      const messages = await channel.messages.fetch({
        limit: 100,
        ...(lastMessageId ? { before: lastMessageId } : {}),
      });

      if (messages.size === 0) break;

      const targetMessages = messages.filter(
        (msg) => msg.author.id === targetUserId,
      );

      if (targetMessages.size > 0) {
        const remaining = amount - deleted;

        const selected = [...targetMessages.values()].slice(
          0,
          Math.min(remaining, 100),
        );

        const result = await channel.bulkDelete(selected, true);
        deleted += result.size;
      }

      lastMessageId = messages.last()?.id;

      if (!lastMessageId || messages.size < 100) break;
    }
  } else {
    while (deleted < amount) {
      const remaining = amount - deleted;
      const batchSize = Math.min(remaining, 100);

      const messages = await channel.messages.fetch({
        limit: batchSize,
      });

      if (messages.size === 0) break;

      const result = await channel.bulkDelete(messages, true);
      deleted += result.size;

      if (messages.size < batchSize || result.size === 0) break;
    }
  }

  if (deleted === 0) {
    await channel.send({
      content: t(
        "مفيش رسائل قابلة للمسح. الرسائل الأقدم من 14 يوم لا يمكن مسحها بالطريقة دي.",
        "No messages could be deleted. Messages older than 14 days cannot be bulk deleted.",
      ),
    });
    return;
  }

  try {
    await sendClearLog(
      guild,
      message.author.toString(),
      deleted,
      channel.toString(),
      targetUserMention,
    );
  } catch (error) {
    console.error("[ClearSystem] Could not send clear log:", error);
  }

  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle(t("تم تنظيف المحادثة", "Chat Cleared"))
    .addFields(
      {
        name: t("بواسطة", "Moderator"),
        value: message.author.toString(),
        inline: true,
      },
      {
        name: t("عدد الرسائل", "Messages Deleted"),
        value: `\`${deleted}\``,
        inline: true,
      },
    )
    .setTimestamp();

  if (targetUserId && targetUserMention) {
    embed.addFields({
      name: t("العضو", "Member"),
      value: targetUserMention,
      inline: true,
    });
  }

  const styledEmbed = applyEmbedStyle(
    guild.id,
    "clear",
    embed,
    {
      amount: deleted,
      moderator: message.author.toString(),
      channel: channel.toString(),
    },
  );

  const confirmation = await channel.send({
    embeds: [styledEmbed],
  });

  setTimeout(() => {
    void confirmation.delete().catch(() => {});
  }, CONFIRMATION_DELETE_MS);
}

export function registerClearSystem(client: Client) {
  client.on(Events.MessageCreate, async (message) => {
    try {
      await handleClear(message);
    } catch (error) {
      console.error("[ClearSystem] Error:", error);

      if (!message.replied && message.guild) {
        const language = await getGuildTextLanguage(message.guild.id);

        await message.reply({
          content: language === "ar"
            ? "حصل خطأ أثناء مسح الرسائل."
            : "An error occurred while clearing messages.",
        }).catch(() => {});
      }
    }
  });
}
