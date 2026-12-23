
import {
  PermissionFlagsBits,
  type Client,
  type Message,
} from "discord.js";

import { hasBotPermission } from "../permissions/permissions.ts";
import { getGuildTextLanguage } from "../i18n/runtime.ts";
import { getLocalizedCommandRemainder } from "../i18n/command-names.ts";

export function registerSaySystem(client: Client) {
  client.on("messageCreate", async (message: Message) => {
    try {
      if (
        message.author.bot ||
        !message.guild ||
        !message.channel.isTextBased()
      ) {
        return;
      }

      const text = await getLocalizedCommandRemainder(
        message.guild.id,
        message.content,
        "say",
      );

      if (text === null) return;

      const language = await getGuildTextLanguage(message.guild.id);
      const t = (ar: string, en: string) =>
        language === "ar" ? ar : en;

      if (!message.member) return;

      if (
        !hasBotPermission(
          message.guild.id,
          message.member,
          "management.say",
        )
      ) {
        await message.reply({
          content: t(
            "مش مسموح لك تستخدم صلاحية **Say**.",
            "You are not allowed to use the **Say** permission.",
          ),
        });
        return;
      }

      if (!text) {
        await message.reply({
          content: t(
            "اكتب الرسالة اللي عايز البوت يقولها.\n\nمثال:\n`ساي أهلاً بيكم في السيرفر`",
            "Enter the message you want the bot to send.\n\nExample:\n`say Welcome to the server`",
          ),
        });
        return;
      }

      if (text.length > 2000) {
        await message.reply({
          content: t(
            "الرسالة طويلة جدًا. الحد الأقصى 2000 حرف.",
            "The message is too long. Maximum length is 2000 characters.",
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
          PermissionFlagsBits.ManageMessages,
        )
      ) {
        await message.reply({
          content: t(
            "البوت محتاج صلاحية **Manage Messages** عشان يمسح أمر ساي.",
            "The bot needs **Manage Messages** permission to delete the Say command.",
          ),
        });
        return;
      }

      await message.delete();

      await message.channel.send({
        content: text,
        allowedMentions: {
          parse: [],
        },
      });
    } catch (error) {
      console.error("[SaySystem] Error:", error);

      if (!message.replied && message.guild) {
        const language = await getGuildTextLanguage(
          message.guild.id,
        );

        await message.reply({
          content:
            language === "ar"
              ? "حصل خطأ أثناء تنفيذ أمر ساي."
              : "An error occurred while executing the Say command.",
        }).catch(() => {});
      }
    }
  });
}
