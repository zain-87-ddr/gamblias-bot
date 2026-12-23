import {
  EmbedBuilder,
  type Guild,
  type GuildMember,
} from "discord.js";

import { getGuildTextLanguage } from "./i18n/runtime.ts";
import { getWelcomeChannelId } from "./settings/guild-settings.ts";
import { applyEmbedStyle } from "./embeds/store.ts";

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

  const embed = new EmbedBuilder()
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

  return applyEmbedStyle(
    guild.id,
    "welcome",
    embed,
    {
      member: member.toString(),
      username: member.user.username,
      server: guild.name,

      // Current and legacy variable names.
      member_count: guild.memberCount,
      count: guild.memberCount,

      account_created: accountCreated,
      joined_at: joinedAt,
    },
  );
}

export async function sendWelcomeMessage(
  guild: Guild,
  member: GuildMember,
) {
  try {
    const language = await getGuildTextLanguage(guild.id);
    const channelId = await getWelcomeChannelId(guild.id);

    if (!channelId) {
      return;
    }

    const channel = await guild.channels.fetch(channelId);

    if (
      !channel ||
      !channel.isTextBased() ||
      !channel.isSendable()
    ) {
      console.error(
        `[Welcome] Configured channel ${channelId} is missing or cannot receive messages in ${guild.name}.`,
      );
      return;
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
  } catch (error) {
    console.error(
      `[Welcome] Could not send welcome message for ${member.user.tag} in ${guild.name}:`,
      error,
    );
  }
}
