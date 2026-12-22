
import {
  EmbedBuilder,
  type Guild,
  type GuildMember,
} from "discord.js";

import { getGuildTextLanguage } from "./i18n/runtime.ts";

export const WELCOME_CHANNEL_ID = "1554179439624196247";

async function createWelcomeEmbed(
  guild: Guild,
  member: GuildMember,
) {
  const language = await getGuildTextLanguage(guild.id);

  const accountCreated =
    `<t:${Math.floor(member.user.createdTimestamp / 1000)}:F>`;

  const joinedAt = member.joinedTimestamp
    ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:F>`
    : language === "ar"
      ? "غير متوفر"
      : "Not available";

  return new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle(
      language === "ar"
        ? "👋 مرحبًا بك"
        : "👋 Welcome",
    )
    .setDescription(
      language === "ar"
        ? `**👤 العضو**\n${member}\n\n` +
          `**🔢 رقم العضو**\n#${guild.memberCount}\n\n` +
          `**📅 تاريخ إنشاء الحساب**\n${accountCreated}\n\n` +
          `**🚪 تاريخ دخوله السيرفر**\n${joinedAt}`
        : `**👤 Member**\n${member}\n\n` +
          `**🔢 Member Number**\n#${guild.memberCount}\n\n` +
          `**📅 Account Created**\n${accountCreated}\n\n` +
          `**🚪 Joined Server**\n${joinedAt}`,
    )
    .setThumbnail(
      member.displayAvatarURL({
        extension: "png",
        size: 256,
      }),
    )
    .setFooter({
      text:
        language === "ar"
          ? `🖼️ صورة العضو • ${member.user.username}`
          : `🖼️ Member Avatar • ${member.user.username}`,
    })
    .setTimestamp();
}

export async function sendWelcomeMessage(
  guild: Guild,
  member: GuildMember,
) {
  const language = await getGuildTextLanguage(guild.id);
  const channel = await guild.channels.fetch(WELCOME_CHANNEL_ID);

  if (!channel || !channel.isTextBased() || !channel.isSendable()) {
    throw new Error(
      `Welcome channel ${WELCOME_CHANNEL_ID} is missing or cannot receive messages in ${guild.name}.`,
    );
  }

  const accountCreated =
    `<t:${Math.floor(member.user.createdTimestamp / 1000)}:F>`;

  const joinedAt = member.joinedTimestamp
    ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:F>`
    : language === "ar"
      ? "غير متوفر"
      : "Not available";

  await channel.send({
    content:
      language === "ar"
        ? `👋 **أهلًا بيك ${member}**\n\n` +
          `أنت العضو رقم **#${guild.memberCount}** في **${guild.name}**.\n\n` +
          `📅 إنشاء الحساب: ${accountCreated}\n` +
          `🚪 دخول السيرفر: ${joinedAt}\n\n` +
          "نتمنى لك وقتًا ممتعًا!"
        : `👋 **Welcome ${member}**\n\n` +
          `You are member **#${guild.memberCount}** of **${guild.name}**.\n\n` +
          `📅 Account created: ${accountCreated}\n` +
          `🚪 Joined server: ${joinedAt}\n\n` +
          "Enjoy your time!",
    embeds: [await createWelcomeEmbed(guild, member)],
  });
}
