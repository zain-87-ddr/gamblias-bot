import {
  EmbedBuilder,
  Events,
  PermissionFlagsBits,
  type Client,
  type GuildMember,
  type Message,
  type Role,
} from "discord.js";

import { hasBotPermission } from "../permissions/permissions.ts";
import { sendRoleLog } from "../logs/index.ts";
import { applyEmbedStyle } from "../embeds/store.ts";
import { createUndoRow } from "../moderation/undo.ts";
import { canManageMemberByHierarchy } from "../moderation/hierarchy.ts";
import { getGuildTextLanguage } from "../i18n/runtime.ts";
import { getLocalizedCommandRemainder } from "../i18n/command-names.ts";

function findRole(message: Message, roleInput: string): Role | null {
  if (!message.guild) return null;

  const input = roleInput.trim();
  const roleById = message.guild.roles.cache.get(input);

  if (roleById) return roleById;

  const mention = input.match(/^<@&(\d+)>$/);

  if (mention) {
    const role = message.guild.roles.cache.get(mention[1]);
    if (role) return role;
  }

  return message.guild.roles.cache.find(
    (role) => role.name.toLowerCase() === input.toLowerCase(),
  ) ?? null;
}

function getTargetMember(message: Message): GuildMember | null {
  if (!message.guild) return null;

  const mentioned = message.mentions.members?.first();
  if (mentioned) return mentioned;

  if (message.reference?.messageId) {
    const repliedUser = message.mentions.repliedUser;

    if (repliedUser) {
      return message.guild.members.cache.get(repliedUser.id) ?? null;
    }
  }

  return null;
}

function getRoleInput(
  remainder: string,
  target: GuildMember,
): string | null {
  const content = remainder
    .replace(new RegExp(`<@!?${target.id}>`, "g"), "")
    .trim();

  return content || null;
}

async function buildRoleEmbed(
  guildId: string,
  template: "role-add" | "role-remove",
  target: GuildMember,
  role: Role,
  moderator: GuildMember,
) {
  const language = await getGuildTextLanguage(guildId);
  const isAdd = template === "role-add";

  return applyEmbedStyle(
    guildId,
    template,
    new EmbedBuilder()
      .setColor(isAdd ? 0x57f287 : 0xed4245)
      .setTitle(
        language === "ar"
          ? isAdd
            ? "تم إعطاء الرتبة"
            : "تم إزالة الرتبة"
          : isAdd
            ? "Role Added"
            : "Role Removed",
      )
      .setDescription(
        language === "ar"
          ? `**العضو:** ${target}\n**الرتبة:** ${role}\n**بواسطة:** ${moderator}`
          : `**Member:** ${target}\n**Role:** ${role}\n**Moderator:** ${moderator}`,
      )
      .setThumbnail(
        target.displayAvatarURL({
          extension: "png",
          size: 256,
        }),
      )
      .setTimestamp()
      .setFooter({
        text: language === "ar" ? "نظام الرتب" : "Role System",
      }),
    {
      member: target.toString(),
      moderator: moderator.toString(),
      role: role.toString(),
    },
  );
}

async function handleRoleCommand(
  message: Message,
  remainder: string,
  action: "add" | "remove",
) {
  if (!message.guild || message.author.bot || !message.member) return;

  const guild = message.guild;
  const language = await getGuildTextLanguage(guild.id);
  const isAdd = action === "add";

  const permission = isAdd ? "roles.give" : "roles.remove";
  const permissionName = isAdd ? "Give Role" : "Remove Role";

  const fail = async (ar: string, en: string) => {
    await message.reply({
      content: language === "ar" ? ar : en,
    });
  };

  if (!hasBotPermission(guild.id, message.member, permission)) {
    await fail(
      `مش مسموح لك تستخدم Permission **${permissionName}**.`,
      `You are not allowed to use the **${permissionName}** permission.`,
    );
    return;
  }

  const target = getTargetMember(message);

  if (!target) {
    await fail(
      "لازم تعمل منشن للعضو أو تستخدم Reply على رسالته.\nمثال:\n`.رول @العضو admin`",
      "Mention a member or reply to their message.\nExample:\n`.role @member admin`",
    );
    return;
  }

  if (!canManageMemberByHierarchy(message.member, target)) {
    await fail(
      "🚫 لا يمكنك تعديل رتب عضو رتبته أعلى منك أو مساوية لرتبتك.",
      "🚫 You cannot manage a member whose highest role is equal to or higher than yours.",
    );
    return;
  }

  const roleInput = getRoleInput(remainder, target);

  if (!roleInput) {
    await fail(
      "اكتب اسم الرتبة أو الـID.\nمثال: `.رول @العضو admin`",
      "Enter the role name or ID.\nExample: `.role @member admin`",
    );
    return;
  }

  const role = findRole(message, roleInput);

  if (!role) {
    await fail(
      `مش لاقي رتبة باسم أو ID **${roleInput}**.`,
      `Could not find a role named or identified by **${roleInput}**.`,
    );
    return;
  }

  if (role.id === guild.id) {
    await fail(
      "مينفعش تستخدم رتبة @everyone.",
      "You cannot use the @everyone role.",
    );
    return;
  }

  if (role.managed) {
    await fail(
      "الرتبة دي Managed ومينفعش البوت يتعامل معاها.",
      "This is a managed role and cannot be assigned by the bot.",
    );
    return;
  }

  const botMember = guild.members.me;

  if (!botMember) {
    await fail(
      "مش قادر أحدد صلاحيات البوت.",
      "Could not identify the bot's permissions.",
    );
    return;
  }

  if (!botMember.permissions.has(PermissionFlagsBits.ManageRoles)) {
    await fail(
      "البوت محتاج صلاحية **Manage Roles**.",
      "The bot needs **Manage Roles** permission.",
    );
    return;
  }

  if (role.position >= botMember.roles.highest.position) {
    await fail(
      "الرتبة أعلى من أو مساوية لأعلى رتبة عند البوت.",
      "This role is higher than or equal to the bot's highest role.",
    );
    return;
  }

  if (
    target.id === guild.ownerId ||
    target.roles.highest.position >= botMember.roles.highest.position
  ) {
    await fail(
      "مينفعش البوت يعدل رتب العضو ده بسبب ترتيب رتبته.",
      "The bot cannot manage this member because of their role hierarchy.",
    );
    return;
  }

  if (isAdd && target.roles.cache.has(role.id)) {
    await fail(
      `${target} معاه رتبة ${role} بالفعل.`,
      `${target} already has ${role}.`,
    );
    return;
  }

  if (!isAdd && !target.roles.cache.has(role.id)) {
    await fail(
      `${target} مش معاه رتبة ${role} أصلًا.`,
      `${target} does not have ${role}.`,
    );
    return;
  }

  if (!message.channel.isSendable()) {
    await fail(
      "مش قادر أبعت رسالة تأكيد في القناة دي.",
      "Cannot send a confirmation message in this channel.",
    );
    return;
  }

  try {
    if (isAdd) {
      await target.roles.add(role, `Role added by ${message.author.tag}`);
    } else {
      await target.roles.remove(role, `Role removed by ${message.author.tag}`);
    }
  } catch (error) {
    console.error("[RoleSystem] Could not update member roles:", error);

    await fail(
      "فشل تعديل الرتبة. راجع صلاحيات البوت وترتيب الرتب.",
      "Could not update the role. Check the bot's permissions and role hierarchy.",
    );
    return;
  }

  try {
    await sendRoleLog(
      guild,
      language === "ar"
        ? isAdd
          ? "تم إعطاء رتبة"
          : "تم إزالة رتبة"
        : isAdd
          ? "Role added"
          : "Role removed",
      role.toString(),
      target.toString(),
      message.member.toString(),
    );
  } catch (error) {
    console.error("[RoleSystem] Could not send role log:", error);
  }

  const embed = await buildRoleEmbed(
    guild.id,
    isAdd ? "role-add" : "role-remove",
    target,
    role,
    message.member,
  );

  const undoRow = createUndoRow({
    kind: isAdd ? "role-add" : "role-remove",
    guildId: guild.id,
    targetId: target.id,
    moderatorId: message.member.id,
    roleId: role.id,
  });

  await message.channel.send({
    embeds: [embed],
    components: [undoRow],
  });
}

export function registerRoleSystem(client: Client) {
  client.on(Events.MessageCreate, async (message) => {
    try {
      if (!message.guild || message.author.bot) return;

      const addRemainder = await getLocalizedCommandRemainder(
        message.guild.id,
        message.content,
        ".رول",
        ".role",
      );

      if (addRemainder !== null) {
        await handleRoleCommand(message, addRemainder, "add");
        return;
      }

      const removeRemainder = await getLocalizedCommandRemainder(
        message.guild.id,
        message.content,
        ".انرول",
        ".unrole",
      );

      if (removeRemainder !== null) {
        await handleRoleCommand(message, removeRemainder, "remove");
      }
    } catch (error) {
      console.error("[RoleSystem] Error:", error);

      if (!message.replied && message.guild) {
        const language = await getGuildTextLanguage(message.guild.id);

        await message.reply({
          content: language === "ar"
            ? "حصل خطأ أثناء تنفيذ أمر الرتبة."
            : "An error occurred while processing the role command.",
        }).catch(() => {});
      }
    }
  });
}
