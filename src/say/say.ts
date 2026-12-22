import {
  PermissionFlagsBits,
  type Client,
  type Message,
} from "discord.js";

import { hasBotPermission } from "../permissions/permissions.ts";
import { getGuildTextLanguage } from "../i18n/runtime.ts";

const SAY_COMMAND = "ساي";

export function registerSaySystem(client: Client) {
  client.on("messageCreate", async (message: Message) => {
    try {
      if (message.author.bot) return;
      if (!message.guild) return;
      if (!message.channel.isTextBased()) return;

      const language = await getGuildTextLanguage(message.guild.id);
      const t = (ar: string, en: string) => language === "ar" ? ar : en;

      const content = message.content.trim();

      if (!content.startsWith(SAY_COMMAND)) return;

      const nextCharacter = content.charAt(SAY_COMMAND.length);

      if (nextCharacter && !/\s/.test(nextCharacter)) return;

      if (!message.member) return;

      if (!hasBotPermission(message.guild.id, message.member, "management.say")) {
        await message.reply({
          content: t(
            "❌ مش مسموح لك تستخدم Permission **Say**.",
            "❌ You are not allowed to use the **Say** permission.",
          ),
        });
        return;
      }

      const text = content.slice(SAY_COMMAND.length).trim();

      if (!text) {
        await message.reply({
          content: t(
            "❌ اكتب الرسالة اللي عايز البوت يقولها.\n\nمثال:\n`ساي أهلاً بيكم في السيرفر ❤️`",
            "❌ Enter the message you want the bot to send.\n\nExample:\n`ساي Welcome to the server ❤️`",
          ),
        });
        return;
      }

      if (text.length > 2000) {
        await message.reply({
          content: t(
            "❌ الرسالة طويلة جدًا. الحد الأقصى 2000 حرف.",
            "❌ The message is too long. Maximum length is 2000 characters.",
          ),
        });
        return;
      }

      const botMember = message.guild.members.me;

      if (!botMember) {
        await message.reply({
          content: t(
            "❌ مش قادر أحدد البوت داخل السيرفر.",
            "❌ Could not identify the bot in this server.",
          ),
        });
        return;
      }

      if (!botMember.permissions.has(PermissionFlagsBits.ManageMessages)) {
        await message.reply({
          content: t(
            "❌ البوت محتاج صلاحية **Manage Messages** عشان يمسح أمر ساي.",
            "❌ The bot needs **Manage Messages** permission to delete the Say command.",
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
    }
  });
}
