import {
  EmbedBuilder,
  PermissionFlagsBits,
  type Client,
  type GuildMember,
  type Message,
} from "discord.js";

import { hasBotPermission } from "../permissions/permissions.ts";
import { sendNicknameLog } from "../logs/index.ts";
import { applyEmbedStyle } from "../embeds/store.ts";
import { getGuildTextLanguage } from "../i18n/runtime.ts";

const NICKNAME_COMMAND = "n";

function getTargetMember(message: Message): GuildMember | null {
  if (!message.guild) return null;

  const mentionedMember = message.mentions.members?.first();
  if (mentionedMember) return mentionedMember;

  if (message.reference?.messageId) {
    const repliedUser = message.mentions.repliedUser;

    if (repliedUser) {
      return message.guild.members.cache.get(repliedUser.id) ?? null;
    }
  }

  return null;
}

function getNickname(
  message: Message,
  targetMember: GuildMember,
): string | null {
  let content = message.content.slice(1).trim();

  content = content
    .replace(new RegExp(`<@!?${targetMember.id}>`, "g"), "")
    .trim();

  return content || null;
}

export function registerNicknameSystem(client: Client) {
  client.on("messageCreate", async (message) => {
    try {
      if (message.author.bot) return;
      if (!message.guild || !message.member) return;

      const language = await getGuildTextLanguage(message.guild.id);
      const t = (ar: string, en: string) => language === "ar" ? ar : en;

      const content = message.content.trim();

      if (!content.toLowerCase().startsWith(NICKNAME_COMMAND)) return;

      const nextCharacter = content.charAt(1);

      if (nextCharacter && !/\s|<|@/.test(nextCharacter)) return;

      if (!hasBotPermission(message.guild.id, message.member, "members.nickname")) {
        await message.reply({
          content: t(
            "❌ مش مسموح لك تستخدم Permission **Nickname**.",
            "❌ You are not allowed to use the **Nickname** permission.",
          ),
        });
        return;
      }

      const targetMember = getTargetMember(message);

      if (!targetMember) {
        await message.reply({
          content: t(
            "❌ لازم تعمل **منشن للعضو** أو تعمل **Reply** على رسالته.\n\nمثال:\n`n @العضو الاسم الجديد`\n\nأو Reply:\n`n الاسم الجديد`",
            "❌ You must **mention the member** or **reply** to their message.\n\nExample:\n`n @member new nickname`\n\nOr reply:\n`n new nickname`",
          ),
        });
        return;
      }

      const nickname = getNickname(message, targetMember);

      if (!nickname) {
        await message.reply({
          content: t(
            "❌ اكتب النيم الجديد بعد منشن العضو.\n\nمثال:\n`n @العضو الاسم الجديد`",
            "❌ Enter the new nickname after mentioning the member.\n\nExample:\n`n @member new nickname`",
          ),
        });
        return;
      }

      if (nickname.length > 32) {
        await message.reply({
          content: t(
            "❌ النيم مينفعش يكون أطول من **32 حرف**.",
            "❌ The nickname cannot be longer than **32 characters**.",
          ),
        });
        return;
      }

      const botMember = message.guild.members.me;

      if (!botMember) {
        await message.reply({
          content: t(
            "❌ مش قادر أحدد صلاحيات البوت.",
            "❌ Could not identify the bot's permissions.",
          ),
        });
        return;
      }

      if (!botMember.permissions.has(PermissionFlagsBits.ManageNicknames)) {
        await message.reply({
          content: t(
            "❌ البوت محتاج صلاحية **Manage Nicknames** عشان يقدر يغير النيم.",
            "❌ The bot needs **Manage Nicknames** permission to change nicknames.",
          ),
        });
        return;
      }

      if (
        targetMember.id === botMember.id ||
        targetMember.roles.highest.position >= botMember.roles.highest.position
      ) {
        await message.reply({
          content: t(
            "❌ مينفعش البوت يغير نيم العضو ده لأن رتبته أعلى من أو مساوية لأعلى رتبة عند البوت.",
            "❌ The bot cannot change this member's nickname because their role is equal to or higher than the bot's highest role.",
          ),
        });
        return;
      }

      const oldNickname = targetMember.nickname ?? targetMember.user.username;

      await targetMember.setNickname(
        nickname,
        `Changed by ${message.author.tag}`,
      );

      await sendNicknameLog(
        message.guild,
        targetMember.toString(),
        oldNickname,
        nickname,
        message.member.toString(),
      );

      const embed = applyEmbedStyle(
        message.guild.id,
        "nickname",
        new EmbedBuilder()
          .setColor(0x5865f2)
          .setTitle(t("✏️ تم تغيير النيم", "✏️ Nickname Changed"))
          .setDescription(
            t(
              `👤 **العضو:** ${targetMember}\n📝 **النيم القديم:** ${oldNickname}\n✨ **النيم الجديد:** ${nickname}\n🛡️ **بواسطة:** ${message.member}`,
              `👤 **Member:** ${targetMember}\n📝 **Old nickname:** ${oldNickname}\n✨ **New nickname:** ${nickname}\n🛡️ **Moderator:** ${message.member}`,
            ),
          )
          .setThumbnail(targetMember.displayAvatarURL({ extension: "png", size: 256 }))
          .setTimestamp()
          .setFooter({
            text: t("نظام تغيير الأسماء", "Nickname System"),
          }),
        {
          member: targetMember.toString(),
          moderator: message.member.toString(),
          old_name: oldNickname,
          new_name: nickname,
        },
      );

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error("[NicknameSystem] Error:", error);

      if (!message.replied && message.guild) {
        const language = await getGuildTextLanguage(message.guild.id);

        await message.reply({
          content: language === "ar"
            ? "❌ حصل خطأ أثناء تغيير النيم."
            : "❌ An error occurred while changing the nickname.",
        });
      }
    }
  });
}
