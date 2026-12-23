
import {
  EmbedBuilder,
  PermissionFlagsBits,
  type Client,
  type TextChannel,
} from "discord.js";

import { hasBotPermission } from "../permissions/permissions.ts";
import { applyEmbedStyle } from "../embeds/store.ts";
import { getGuildTextLanguage } from "../i18n/runtime.ts";
import { getLocalizedCommandRemainder } from "../i18n/command-names.ts";

export function registerLockSystem(client: Client) {
  client.on("messageCreate", async (message) => {
    try {
      if (
        message.author.bot ||
        !message.guild ||
        !message.channel.isTextBased()
      ) {
        return;
      }

      const lockRemainder = await getLocalizedCommandRemainder(
        message.guild.id,
        message.content,
        "lock",
      );

      const unlockRemainder = await getLocalizedCommandRemainder(
        message.guild.id,
        message.content,
        "unlock",
      );

      const isLock = lockRemainder !== null;
      const isUnlock = unlockRemainder !== null;

      if (!isLock && !isUnlock) return;

      const language = await getGuildTextLanguage(message.guild.id);
      const t = (ar: string, en: string) =>
        language === "ar" ? ar : en;

      if (!message.member) return;

      const permission = isLock
        ? "channels.lock"
        : "channels.unlock";

      const permissionName = isLock ? "Lock" : "Unlock";

      if (
        !hasBotPermission(
          message.guild.id,
          message.member,
          permission,
        )
      ) {
        await message.reply({
          content: t(
            `مش مسموح لك تستخدم صلاحية **${permissionName}**.`,
            `You are not allowed to use the **${permissionName}** permission.`,
          ),
        });
        return;
      }

      const channel = message.channel;

      if (channel.type !== 0) {
        await message.reply({
          content: t(
            "الأمر ده يشتغل في القنوات النصية فقط.",
            "This command only works in text channels.",
          ),
        });
        return;
      }

      const botMember = message.guild.members.me;

      if (!botMember) {
        await message.reply({
          content: t(
            "مش قادر أحدد البوت داخل السيرفر.",
            "Could not identify the bot in this server.",
          ),
        });
        return;
      }

      if (
        !botMember.permissions.has(
          PermissionFlagsBits.ManageChannels,
        )
      ) {
        await message.reply({
          content: t(
            "البوت محتاج صلاحية **Manage Channels** عشان يقدر يقفل أو يفتح القناة.",
            "The bot needs **Manage Channels** permission to lock or unlock this channel.",
          ),
        });
        return;
      }

      const everyoneRole = message.guild.roles.everyone;

      if (isLock) {
        await (channel as TextChannel).permissionOverwrites.edit(
          everyoneRole,
          { SendMessages: false },
        );

        const embed = applyEmbedStyle(
          message.guild.id,
          "lock",
          new EmbedBuilder()
            .setColor(0xed4245)
            .setTitle(t("تم قفل القناة", "Channel Locked"))
            .setDescription(
              t(
                `**القناة:** ${channel}\n**بواسطة:** ${message.member}`,
                `**Channel:** ${channel}\n**By:** ${message.member}`,
              ),
            )
            .setTimestamp()
            .setFooter({
              text: t(
                "نظام قفل القنوات",
                "Channel Lock System",
              ),
            }),
          {
            channel: channel.toString(),
            moderator: message.member.toString(),
          },
        );

        await message.reply({ embeds: [embed] });
        return;
      }

      await (channel as TextChannel).permissionOverwrites.edit(
        everyoneRole,
        { SendMessages: null },
      );

      const embed = applyEmbedStyle(
        message.guild.id,
        "unlock",
        new EmbedBuilder()
          .setColor(0x57f287)
          .setTitle(t("تم فتح القناة", "Channel Unlocked"))
          .setDescription(
            t(
              `**القناة:** ${channel}\n**بواسطة:** ${message.member}`,
              `**Channel:** ${channel}\n**By:** ${message.member}`,
            ),
          )
          .setTimestamp()
          .setFooter({
            text: t(
              "نظام قفل القنوات",
              "Channel Lock System",
            ),
          }),
        {
          channel: channel.toString(),
          moderator: message.member.toString(),
        },
      );

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error("[LockSystem] Error:", error);

      if (!message.replied && message.guild) {
        const language = await getGuildTextLanguage(
          message.guild.id,
        );

        await message.reply({
          content:
            language === "ar"
              ? "حصل خطأ أثناء قفل أو فتح القناة."
              : "An error occurred while locking or unlocking the channel.",
        }).catch(() => {});
      }
    }
  });
}
