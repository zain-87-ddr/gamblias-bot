import {
  type RoleSelectMenuInteraction,
} from "discord.js";

import {
  giveAutoRoleToExistingMembers,
  setAutoRole,
} from "./autorole.ts";

import {
  hasBotPermission,
} from "../permissions/permissions.ts";

import {
  getGuildTextLanguage,
} from "../i18n/runtime.ts";

export async function handleAutoRoleInteraction(
  interaction: RoleSelectMenuInteraction,
): Promise<void> {
  const guild = interaction.guild;

  if (!guild) {
    await interaction.reply({
      content: "This interaction must be used inside a server.",
      ephemeral: true,
    });
    return;
  }

  const language = await getGuildTextLanguage(guild.id);

  const t = (ar: string, en: string) =>
    language === "ar" ? ar : en;

  if (!interaction.member) {
    await interaction.reply({
      content: t(
        "مش قادر أحدد العضو.",
        "Could not identify the member.",
      ),
      ephemeral: true,
    });
    return;
  }

  if (
    !hasBotPermission(
      guild.id,
      interaction.member,
      "roles.autorole",
    )
  ) {
    await interaction.reply({
      content: t(
        "مش مسموح لك تستخدم صلاحية Auto Role.",
        "You are not allowed to use the Auto Role permission.",
      ),
      ephemeral: true,
    });
    return;
  }

  const roleId = interaction.values[0];
  const role = guild.roles.cache.get(roleId);

  if (!role) {
    await interaction.update({
      content: t(
        "مش قادر ألاقي الرتبة دي. اختار رتبة تانية.",
        "Could not find that role. Please choose another role.",
      ),
      components: [],
    });
    return;
  }

  const botMember = guild.members.me;

  if (!botMember) {
    await interaction.update({
      content: t(
        "مش قادر أحدد صلاحيات البوت.",
        "Could not determine the bot's permissions.",
      ),
      components: [],
    });
    return;
  }

  if (role.id === guild.id) {
    await interaction.update({
      content: t(
        "مينفعش تستخدم رتبة @everyone.",
        "The @everyone role cannot be used as Auto Role.",
      ),
      components: [],
    });
    return;
  }

  if (role.managed) {
    await interaction.update({
      content: t(
        "الرتبة دي Managed ومينفعش البوت يديها للأعضاء.",
        "This is a managed role and cannot be assigned by the bot.",
      ),
      components: [],
    });
    return;
  }

  if (role.position >= botMember.roles.highest.position) {
    await interaction.update({
      content: t(
        "البوت مينفعش يدي الرتبة دي لأنها أعلى من أو مساوية لأعلى رتبة عنده.",
        "The bot cannot assign this role because it is equal to or higher than its highest role.",
      ),
      components: [],
    });
    return;
  }

  await interaction.deferUpdate();

  try {
    setAutoRole(guild, role);

    await interaction.editReply({
      content: t(
        `جاري إعداد ${role} كرتبة تلقائية للأعضاء الموجودين حاليًا...\n\nقد تستغرق العملية بعض الوقت حسب عدد أعضاء السيرفر.`,
        `Setting ${role} as the automatic role for existing members...\n\nThis may take some time depending on the server size.`,
      ),
      components: [],
    });

    const result = await giveAutoRoleToExistingMembers(
      guild,
      role,
    );

    if (!result) {
      await interaction.editReply({
        content: t(
          `تم تحديد ${role} كرتبة تلقائية، لكن حصلت مشكلة أثناء معالجة الأعضاء الموجودين.\n\nالأعضاء الجدد سيحصلون على الرتبة تلقائيًا.`,
          `${role} was selected as the automatic role, but an error occurred while processing existing members.\n\nNew members will receive the role automatically.`,
        ),
        components: [],
      });
      return;
    }

    await interaction.editReply({
      content: t(
        [
          `تم تحديد ${role} كرتبة تلقائية بنجاح.`,
          "",
          `تم إعطاء الرتبة لـ **${result.addedCount}** عضو.`,
          `تم تخطي **${result.skippedCount}** عضو.`,
          `فشل إعطاء الرتبة لـ **${result.failedCount}** عضو.`,
          "",
          "أي عضو جديد يدخل السيرفر سيحصل على الرتبة تلقائيًا.",
        ].join("\n"),
        [
          `${role} was successfully set as the automatic role.`,
          "",
          `Role assigned to **${result.addedCount}** members.`,
          `**${result.skippedCount}** members skipped.`,
          `Failed to assign the role to **${result.failedCount}** members.`,
          "",
          "Every new member who joins will receive this role automatically.",
        ].join("\n"),
      ),
      components: [],
    });
  } catch (error) {
    console.error(
      `[AutoRole] Interaction failed in guild ${guild.id}:`,
      error,
    );

    await interaction.editReply({
      content: t(
        "حصل خطأ أثناء إعداد الرتبة التلقائية. راجع صلاحيات البوت وحاول مرة تانية.",
        "An error occurred while setting up Auto Role. Check the bot's permissions and try again.",
      ),
      components: [],
    });
  }
}
