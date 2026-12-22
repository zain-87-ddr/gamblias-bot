
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  RoleSelectMenuBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  type ButtonInteraction,
  type ChatInputCommandInteraction,
  type Guild,
  type Role,
} from "discord.js";
import fs from "node:fs";
import path from "node:path";

import { getGuildLanguageOrDefault } from "../settings/guild-settings.ts";
import type { GuildLanguage } from "../settings/guild-settings.ts";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "permissions.json");

export const PERMISSIONS_ROLE_SELECT = "permissions_role_select";
export const PERMISSIONS_ACCESS_ROLE = "permissions_access_role";
export const PERMISSIONS_ACCESS_ROLE_SELECT = "permissions_access_role_select";
export const PERMISSIONS_CATEGORY_SELECT = "permissions_category_select";
export const PERMISSIONS_PERMISSION_SELECT = "permissions_permission_select";
export const PERMISSIONS_BACK = "permissions_back";
export const PERMISSIONS_CLOSE = "permissions_close";
export const PERMISSIONS_ENABLE_ALL = "permissions_enable_all";
export const PERMISSIONS_DISABLE_ALL = "permissions_disable_all";
export const PERMISSIONS_RESET = "permissions_reset";
export const PERMISSIONS_VIEW_ALL = "permissions_view_all";

type PermissionId =
  | "moderation.warn"
  | "moderation.unwarn"
  | "moderation.timeout"
  | "moderation.untimeout"
  | "moderation.ban"
  | "moderation.unban"
  | "moderation.clear"
  | "roles.give"
  | "roles.remove"
  | "roles.autorole"
  | "members.nickname"
  | "channels.lock"
  | "channels.unlock"
  | "management.say"
  | "management.tickets"
  | "logs.ban"
  | "logs.timeout"
  | "logs.warn"
  | "logs.clear"
  | "logs.automod"
  | "logs.member"
  | "logs.message"
  | "logs.vc"
  | "logs.ticket"
  | "logs.channel"
  | "logs.nickname"
  | "logs.role";

type PermissionsData = {
  [guildId: string]: {
    accessRoleId?: string;
    roles: {
      [roleId: string]: {
        permissions: PermissionId[];
      };
    };
  };
};

const translations = {
  ar: {
    title: "مدير الصلاحيات",
    mainDescription: "اختار الرتبة اللي عايز تدير صلاحياتها داخل النظام.\n\nكل التعديلات بتتحفظ تلقائيًا.",
    selectRole: "اختار رتبة",
    accessButton: "إدارة صلاحية استخدام الأمر",
    footer: "مدير الصلاحيات",
    enabled: "مفعّل",
    disabled: "غير مفعّل",
    total: "الإجمالي",
    chooseCategory: "اختار القسم اللي عايز تعدّل صلاحياته.",
    categoryPlaceholder: "اختار قسم",
    viewAll: "عرض الكل",
    enableAll: "تفعيل الكل",
    disableAll: "تعطيل الكل",
    reset: "إعادة ضبط",
    close: "إغلاق",
    back: "رجوع",
    permissionTitle: "إعدادات الصلاحيات",
    choosePermission: "اختار صلاحية لتغيير حالتها",
    permissionPlaceholder: "اختار صلاحية",
    currentlyEnabled: "الحالة الحالية: مفعّلة",
    currentlyDisabled: "الحالة الحالية: غير مفعّلة",
    allTitle: "كل الصلاحيات",
    accessTitle: "إدارة الوصول لمدير الصلاحيات",
    accessDescription: "اختار الرتبة المسموح لها باستخدام الأمر.\n\nالمالك يظل لديه الوصول دائمًا.",
    currentAccess: "الوصول الحالي",
    removeAccess: "إزالة رتبة الوصول",
    cancel: "إلغاء",
    chooseAccessRole: "اختار الرتبة المسموح لها باستخدام الأمر",
    ownerOnly: "المالك فقط يقدر ينفّذ الإجراء ده.",
    everyoneManaged: "مينفعش تختار رتبة everyone أو رتبة مُدارة بواسطة بوت.",
    noAccess: "مش مسموح لك تستخدم مدير الصلاحيات.",
    guildOnly: "الأمر ده لازم يتستخدم داخل سيرفر.",
    roleMissing: "الرتبة دي مش موجودة.",
    categoryMissing: "القسم ده غير معروف.",
    permissionMissing: "الصلاحية دي غير معروفة.",
    closed: "تم إغلاق مدير الصلاحيات.",
    categories: {
      moderation: "الإشراف",
      roles: "الرتب",
      members: "الأعضاء",
      channels: "القنوات",
      management: "الإدارة",
      logs: "السجلات",
    },
    categoryDescriptions: {
      moderation: "التحذيرات والحظر والمهلة ومسح الرسائل",
      roles: "إضافة الرتب وإزالتها والرتب التلقائية",
      members: "إدارة أسماء الأعضاء",
      channels: "قفل القنوات وفتحها",
      management: "إدارة النظام والتذاكر والرسائل",
      logs: "التحكم في الوصول إلى قنوات السجلات",
    },
    permissions: {
      "moderation.warn": "إرسال تحذير",
      "moderation.unwarn": "إزالة تحذير",
      "moderation.timeout": "إعطاء مهلة",
      "moderation.untimeout": "إزالة المهلة",
      "moderation.ban": "حظر عضو",
      "moderation.unban": "إلغاء الحظر",
      "moderation.clear": "مسح الرسائل",
      "roles.give": "إعطاء رتبة",
      "roles.remove": "إزالة رتبة",
      "roles.autorole": "إدارة الرتبة التلقائية",
      "members.nickname": "تغيير الاسم",
      "channels.lock": "قفل القناة",
      "channels.unlock": "فتح القناة",
      "management.say": "إرسال رسالة باسم البوت",
      "management.tickets": "إدارة التذاكر",
      "logs.ban": "سجلات الحظر",
      "logs.timeout": "سجلات المهلة",
      "logs.warn": "سجلات التحذيرات",
      "logs.clear": "سجلات مسح الرسائل",
      "logs.automod": "سجلات الحماية التلقائية",
      "logs.member": "سجلات الأعضاء",
      "logs.message": "سجلات الرسائل",
      "logs.vc": "سجلات الصوت",
      "logs.ticket": "سجلات التذاكر",
      "logs.channel": "سجلات القنوات",
      "logs.nickname": "سجلات تغيير الأسماء",
      "logs.role": "سجلات الرتب",
    },
  },
  en: {
    title: "Permission Manager",
    mainDescription: "Choose the role whose system permissions you want to manage.\n\nAll changes are saved automatically.",
    selectRole: "Select a role",
    accessButton: "Manage command access",
    footer: "Permission Manager",
    enabled: "Enabled",
    disabled: "Disabled",
    total: "Total",
    chooseCategory: "Choose the category whose permissions you want to manage.",
    categoryPlaceholder: "Select a category",
    viewAll: "View All",
    enableAll: "Enable All",
    disableAll: "Disable All",
    reset: "Reset",
    close: "Close",
    back: "Back",
    permissionTitle: "Permission Settings",
    choosePermission: "Select a permission to change its status",
    permissionPlaceholder: "Select a permission",
    currentlyEnabled: "Currently enabled",
    currentlyDisabled: "Currently disabled",
    allTitle: "All Permissions",
    accessTitle: "Permission Manager Access",
    accessDescription: "Choose the role allowed to use this command.\n\nThe server owner always keeps access.",
    currentAccess: "Current access",
    removeAccess: "Remove Access Role",
    cancel: "Cancel",
    chooseAccessRole: "Select the role allowed to use this command",
    ownerOnly: "Only the server owner can perform this action.",
    everyoneManaged: "You cannot select @everyone or a managed role.",
    noAccess: "You are not allowed to use the Permission Manager.",
    guildOnly: "This command must be used inside a server.",
    roleMissing: "This role could not be found.",
    categoryMissing: "Unknown category.",
    permissionMissing: "Unknown permission.",
    closed: "Permission Manager has been closed.",
    categories: {
      moderation: "Moderation",
      roles: "Roles",
      members: "Members",
      channels: "Channels",
      management: "Management",
      logs: "Logs",
    },
    categoryDescriptions: {
      moderation: "Warnings, bans, timeouts and message clearing",
      roles: "Give roles, remove roles and automatic roles",
      members: "Member nickname management",
      channels: "Lock and unlock channels",
      management: "System, ticket and message management",
      logs: "Control access to logging channels",
    },
    permissions: {
      "moderation.warn": "Warn",
      "moderation.unwarn": "Unwarn",
      "moderation.timeout": "Timeout",
      "moderation.untimeout": "Remove Timeout",
      "moderation.ban": "Ban",
      "moderation.unban": "Unban",
      "moderation.clear": "Clear Messages",
      "roles.give": "Give Role",
      "roles.remove": "Remove Role",
      "roles.autorole": "Manage Auto Role",
      "members.nickname": "Change Nickname",
      "channels.lock": "Lock Channel",
      "channels.unlock": "Unlock Channel",
      "management.say": "Send Message as Bot",
      "management.tickets": "Manage Tickets",
      "logs.ban": "Ban Logs",
      "logs.timeout": "Timeout Logs",
      "logs.warn": "Warning Logs",
      "logs.clear": "Message Clear Logs",
      "logs.automod": "AutoMod Logs",
      "logs.member": "Member Logs",
      "logs.message": "Message Logs",
      "logs.vc": "Voice Logs",
      "logs.ticket": "Ticket Logs",
      "logs.channel": "Channel Logs",
      "logs.nickname": "Nickname Logs",
      "logs.role": "Role Logs",
    },
  },
} as const;

type CategoryId = keyof typeof translations.en.categories;

const BOT_PERMISSIONS: Record<CategoryId, PermissionId[]> = {
  moderation: [
    "moderation.warn",
    "moderation.unwarn",
    "moderation.timeout",
    "moderation.untimeout",
    "moderation.ban",
    "moderation.unban",
    "moderation.clear",
  ],
  roles: ["roles.give", "roles.remove", "roles.autorole"],
  members: ["members.nickname"],
  channels: ["channels.lock", "channels.unlock"],
  management: ["management.say", "management.tickets"],
  logs: [
    "logs.ban",
    "logs.timeout",
    "logs.warn",
    "logs.clear",
    "logs.automod",
    "logs.member",
    "logs.message",
    "logs.vc",
    "logs.ticket",
    "logs.channel",
    "logs.nickname",
    "logs.role",
  ],
};

const LOG_CATEGORY_NAMES = ["SYSTEM LOGS", "LOGS", "GAMBLIAS LOGS"];

const LOG_PERMISSION_CHANNELS: Partial<Record<PermissionId, string>> = {
  "logs.ban": "ban",
  "logs.timeout": "timeout",
  "logs.warn": "warn",
  "logs.clear": "clear",
  "logs.automod": "automod",
  "logs.member": "member",
  "logs.message": "message",
  "logs.vc": "vc",
  "logs.ticket": "ticket",
  "logs.channel": "channel",
  "logs.nickname": "nickname",
  "logs.role": "role",
};

let data: PermissionsData = {};

function ensureDataFile() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({}, null, 2), "utf8");
  }
}

function loadData() {
  try {
    ensureDataFile();
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    data = raw.trim() ? JSON.parse(raw) : {};
  } catch (error) {
    console.error("[Permissions] Could not load permissions:", error);
    data = {};
  }
}

function saveData() {
  try {
    ensureDataFile();
    const tempFile = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), "utf8");
    fs.renameSync(tempFile, DATA_FILE);
  } catch (error) {
    console.error("[Permissions] Could not save permissions:", error);
  }
}

loadData();

async function getText(guildId: string) {
  const language = await getGuildLanguageOrDefault(guildId);
  return translations[language] ?? translations.en;
}

function getGuildData(guildId: string) {
  if (!data[guildId]) data[guildId] = { roles: {} };
  return data[guildId];
}

function getAllPermissions(): PermissionId[] {
  return Object.values(BOT_PERMISSIONS).flat();
}

function getCategoryPermissions(category: string): PermissionId[] {
  if (!(category in BOT_PERMISSIONS)) return [];
  return BOT_PERMISSIONS[category as CategoryId];
}

function getRolePermissions(guildId: string, roleId: string): PermissionId[] {
  return getGuildData(guildId).roles[roleId]?.permissions ?? [];
}

export function getPermissionAccessRoleId(guildId: string) {
  return getGuildData(guildId).accessRoleId;
}

export function setPermissionAccessRole(guildId: string, roleId: string) {
  getGuildData(guildId).accessRoleId = roleId;
  saveData();
}

export function removePermissionAccessRole(guildId: string) {
  delete getGuildData(guildId).accessRoleId;
  saveData();
}

export function canUsePermissionsCommand(guild: Guild, member: any) {
  if (member.id === guild.ownerId) return true;

  const accessRoleId = getPermissionAccessRoleId(guild.id);
  if (!accessRoleId) return false;

  return member.roles.cache.has(accessRoleId);
}

export function hasBotPermission(
  guildId: string,
  member: any,
  permission: PermissionId,
) {
  if (member.id === member.guild.ownerId) return true;

  const guildData = getGuildData(guildId);

  for (const role of member.roles.cache.values()) {
    if (guildData.roles[role.id]?.permissions.includes(permission)) {
      return true;
    }
  }

  return false;
}

async function syncLogPermission(guild: Guild, permission: PermissionId) {
  const channelName = LOG_PERMISSION_CHANNELS[permission];
  if (!channelName) return;

  try {
    const channels = await guild.channels.fetch();

    const category = channels.find(
      channel =>
        channel?.type === 4 && LOG_CATEGORY_NAMES.includes(channel.name),
    );

    if (!category) {
      console.error("[Permissions] Logging category was not found.");
      return;
    }

    const channel = channels.find(
      item =>
        item?.type === 0 &&
        item.name === channelName &&
        item.parentId === category.id,
    );

    if (!channel) {
      console.error(`[Permissions] Log channel "${channelName}" was not found.`);
      return;
    }

    const guildData = getGuildData(guild.id);

    const permissionRoles = Object.entries(guildData.roles)
      .filter(([, roleData]) => roleData.permissions.includes(permission))
      .map(([roleId]) => guild.roles.cache.get(roleId))
      .filter(
        (role): role is Role =>
          !!role && !role.managed && role.id !== guild.id,
      );

    const highestPermissionRole = [...permissionRoles].sort(
      (a, b) => b.position - a.position,
    )[0];

    for (const roleId of Object.keys(guildData.roles)) {
      const role = guild.roles.cache.get(roleId);
      if (!role || role.id === guild.id || role.managed) continue;

      if (!getRolePermissions(guild.id, role.id).includes(permission)) {
        try {
          await channel.permissionOverwrites.edit(role.id, {
            ViewChannel: null,
            SendMessages: null,
          });
        } catch {
          // Ignore roles without an editable overwrite.
        }
      }
    }

    if (!highestPermissionRole) return;

    for (const role of permissionRoles) {
      await channel.permissionOverwrites.edit(role.id, {
        ViewChannel: true,
        SendMessages: false,
      });
    }

    for (const role of guild.roles.cache.values()) {
      if (role.id === guild.id || role.managed) continue;

      if (role.position > highestPermissionRole.position) {
        await channel.permissionOverwrites.edit(role.id, {
          ViewChannel: true,
          SendMessages: true,
        });
      }
    }
  } catch (error) {
    console.error(`[Permissions] Failed to sync ${permission}:`, error);
  }
}

async function syncAllLogPermissions(guild: Guild) {
  for (const permission of Object.keys(LOG_PERMISSION_CHANNELS) as PermissionId[]) {
    await syncLogPermission(guild, permission);
  }
}

async function setRolePermission(
  guild: Guild,
  roleId: string,
  permission: PermissionId,
  enabled: boolean,
) {
  const guildData = getGuildData(guild.id);

  if (!guildData.roles[roleId]) {
    guildData.roles[roleId] = { permissions: [] };
  }

  const permissions = guildData.roles[roleId].permissions;
  const index = permissions.indexOf(permission);

  if (enabled && index === -1) permissions.push(permission);
  if (!enabled && index !== -1) permissions.splice(index, 1);

  saveData();

  if (permission.startsWith("logs.")) {
    await syncLogPermission(guild, permission);
  }
}

async function enableAll(guild: Guild, roleId: string) {
  getGuildData(guild.id).roles[roleId] = {
    permissions: getAllPermissions(),
  };
  saveData();
  await syncAllLogPermissions(guild);
}

async function disableAll(guild: Guild, roleId: string) {
  getGuildData(guild.id).roles[roleId] = { permissions: [] };
  saveData();
  await syncAllLogPermissions(guild);
}

async function resetRole(guild: Guild, roleId: string) {
  delete getGuildData(guild.id).roles[roleId];
  saveData();
  await syncAllLogPermissions(guild);
}

function footer(text: string) {
  return { text };
}

async function buildMainPanel(guild: Guild, isOwner: boolean) {
  const t = await getText(guild.id);

  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle(`⚙️ ${t.title}`)
    .setDescription(t.mainDescription)
    .setFooter(footer(`${guild.name} • ${t.footer}`));

  const roleMenu = new RoleSelectMenuBuilder()
    .setCustomId(PERMISSIONS_ROLE_SELECT)
    .setPlaceholder(`🎭 ${t.selectRole}`)
    .setMinValues(1)
    .setMaxValues(1);

  const rows: any[] = [
    new ActionRowBuilder<RoleSelectMenuBuilder>().addComponents(roleMenu),
  ];

  if (isOwner) {
    const accessButton = new ButtonBuilder()
      .setCustomId(PERMISSIONS_ACCESS_ROLE)
      .setLabel(t.accessButton)
      .setEmoji("👑")
      .setStyle(ButtonStyle.Secondary);

    rows.push(
      new ActionRowBuilder<ButtonBuilder>().addComponents(accessButton),
    );
  }

  return { embeds: [embed], components: rows };
}

async function buildCategoryPanel(guild: Guild, role: Role) {
  const t = await getText(guild.id);
  const permissions = getRolePermissions(guild.id, role.id);
  const total = getAllPermissions().length;
  const enabled = permissions.length;
  const disabled = total - enabled;

  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle(`⚙️ ${t.title}`)
    .setDescription(
      `🎭 **Role:** ${role}\n\n` +
      `🟢 **${t.enabled}:** ${enabled}\n` +
      `🔴 **${t.disabled}:** ${disabled}\n` +
      `📊 **${t.total}:** ${total}\n\n` +
      t.chooseCategory,
    )
    .setFooter(footer(`${guild.name} • ${t.footer}`));

  const categoryMenu = new StringSelectMenuBuilder()
    .setCustomId(`${PERMISSIONS_CATEGORY_SELECT}:${role.id}`)
    .setPlaceholder(`🔧 ${t.categoryPlaceholder}`)
    .addOptions(
      ...(
        Object.keys(BOT_PERMISSIONS) as CategoryId[]
      ).map(category =>
        new StringSelectMenuOptionBuilder()
          .setLabel(t.categories[category])
          .setDescription(t.categoryDescriptions[category])
          .setValue(category)
          .setEmoji(
            ({
              moderation: "🛡️",
              roles: "🎭",
              members: "👤",
              channels: "🔒",
              management: "⚙️",
              logs: "📋",
            })[category],
          ),
      ),
    );

  const viewButton = new ButtonBuilder()
    .setCustomId(`${PERMISSIONS_VIEW_ALL}:${role.id}`)
    .setLabel(t.viewAll)
    .setEmoji("📋")
    .setStyle(ButtonStyle.Primary);

  const enableButton = new ButtonBuilder()
    .setCustomId(`${PERMISSIONS_ENABLE_ALL}:${role.id}`)
    .setLabel(t.enableAll)
    .setEmoji("🟢")
    .setStyle(ButtonStyle.Success);

  const disableButton = new ButtonBuilder()
    .setCustomId(`${PERMISSIONS_DISABLE_ALL}:${role.id}`)
    .setLabel(t.disableAll)
    .setEmoji("🔴")
    .setStyle(ButtonStyle.Danger);

  const resetButton = new ButtonBuilder()
    .setCustomId(`${PERMISSIONS_RESET}:${role.id}`)
    .setLabel(t.reset)
    .setEmoji("🔄")
    .setStyle(ButtonStyle.Secondary);

  const closeButton = new ButtonBuilder()
    .setCustomId(PERMISSIONS_CLOSE)
    .setLabel(t.close)
    .setEmoji("✖️")
    .setStyle(ButtonStyle.Danger);

  return {
    embeds: [embed],
    components: [
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(categoryMenu),
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        viewButton,
        enableButton,
        disableButton,
      ),
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        resetButton,
        closeButton,
      ),
    ],
  };
}

async function buildPermissionPanel(
  guild: Guild,
  role: Role,
  category: string,
) {
  const t = await getText(guild.id);

  if (!(category in BOT_PERMISSIONS)) {
    return {
      content: `❌ ${t.categoryMissing}`,
      embeds: [],
      components: [],
    };
  }

  const permissions = getCategoryPermissions(category);
  const enabled = getRolePermissions(guild.id, role.id);

  const categoryName = t.categories[category as CategoryId];

  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle(`⚙️ ${t.permissionTitle}`)
    .setDescription(
      `🎭 **Role:** ${role}\n` +
      `📂 **${categoryName}**\n\n` +
      `${t.choosePermission}\n\n` +
      `🟢 ${t.enabled}\n` +
      `🔴 ${t.disabled}`,
    )
    .setFooter(footer(`${guild.name} • ${t.footer}`));

  const menu = new StringSelectMenuBuilder()
    .setCustomId(`${PERMISSIONS_PERMISSION_SELECT}:${role.id}:${category}`)
    .setPlaceholder(`🔧 ${t.permissionPlaceholder}`)
    .setMinValues(1)
    .setMaxValues(1);

  for (const permission of permissions) {
    const isEnabled = enabled.includes(permission);

    menu.addOptions(
      new StringSelectMenuOptionBuilder()
        .setLabel(
          `${isEnabled ? "🟢" : "🔴"} ${t.permissions[permission]}`,
        )
        .setDescription(
          isEnabled ? t.currentlyEnabled : t.currentlyDisabled,
        )
        .setValue(permission),
    );
  }

  const backButton = new ButtonBuilder()
    .setCustomId(`${PERMISSIONS_BACK}:${role.id}`)
    .setLabel(t.back)
    .setEmoji("↩️")
    .setStyle(ButtonStyle.Secondary);

  const closeButton = new ButtonBuilder()
    .setCustomId(PERMISSIONS_CLOSE)
    .setLabel(t.close)
    .setEmoji("✖️")
    .setStyle(ButtonStyle.Danger);

  return {
    embeds: [embed],
    components: [
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu),
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        backButton,
        closeButton,
      ),
    ],
  };
}

async function buildAllPermissionsPanel(guild: Guild, role: Role) {
  const t = await getText(guild.id);
  const enabled = getRolePermissions(guild.id, role.id);

  const lines = getAllPermissions().map(permission => {
    const state = enabled.includes(permission) ? "🟢" : "🔴";
    return `${state} **${t.permissions[permission]}**`;
  });

  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle(`📋 ${t.allTitle}`)
    .setDescription(`🎭 **Role:** ${role}\n\n${lines.join("\n")}`)
    .setFooter(footer(`🟢 ${t.enabled} • 🔴 ${t.disabled}`));

  const backButton = new ButtonBuilder()
    .setCustomId(`${PERMISSIONS_BACK}:${role.id}`)
    .setLabel(t.back)
    .setEmoji("↩️")
    .setStyle(ButtonStyle.Secondary);

  const closeButton = new ButtonBuilder()
    .setCustomId(PERMISSIONS_CLOSE)
    .setLabel(t.close)
    .setEmoji("✖️")
    .setStyle(ButtonStyle.Danger);

  return {
    embeds: [embed],
    components: [
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        backButton,
        closeButton,
      ),
    ],
  };
}

export async function openPermissionsPanel(
  interaction: ChatInputCommandInteraction,
) {
  const guild = interaction.guild;

  if (!guild) {
    await interaction.reply({
      content: "❌ الأمر ده لازم يتستخدم داخل سيرفر.",
      ephemeral: true,
    });
    return;
  }

  const t = await getText(guild.id);
  const member = interaction.member as any;

  if (!canUsePermissionsCommand(guild, member)) {
    await interaction.reply({
      content: `❌ ${t.noAccess}`,
      ephemeral: true,
    });
    return;
  }

  await interaction.reply({
    ...(await buildMainPanel(
      guild,
      interaction.user.id === guild.ownerId,
    )),
    ephemeral: true,
  });
}

export async function handlePermissionsInteraction(
  interaction: any | ButtonInteraction,
) {
  if (!interaction.guild) return;

  const guild = interaction.guild as Guild;
  const member = interaction.member as any;
  const t = await getText(guild.id);

  if (!canUsePermissionsCommand(guild, member)) {
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({
        content: `❌ ${t.noAccess}`,
        ephemeral: true,
      });
    }
    return;
  }

  if (
    interaction.isRoleSelectMenu?.() &&
    interaction.customId === PERMISSIONS_ROLE_SELECT
  ) {
    const role = guild.roles.cache.get(interaction.values[0]);

    if (!role) {
      await interaction.update({
        content: `❌ ${t.roleMissing}`,
        embeds: [],
        components: [],
      });
      return;
    }

    await interaction.update(await buildCategoryPanel(guild, role));
    return;
  }

  if (
    interaction.isButton?.() &&
    interaction.customId === PERMISSIONS_ACCESS_ROLE
  ) {
    if (interaction.user.id !== guild.ownerId) {
      await interaction.reply({
        content: `❌ ${t.ownerOnly}`,
        ephemeral: true,
      });
      return;
    }

    const currentRoleId = getPermissionAccessRoleId(guild.id);
    const currentRole = currentRoleId
      ? guild.roles.cache.get(currentRoleId)
      : null;

    const menu = new RoleSelectMenuBuilder()
      .setCustomId(PERMISSIONS_ACCESS_ROLE_SELECT)
      .setPlaceholder(`👑 ${t.chooseAccessRole}`)
      .setMinValues(1)
      .setMaxValues(1);

    const embed = new EmbedBuilder()
      .setColor(0xf1c40f)
      .setTitle(`👑 ${t.accessTitle}`)
      .setDescription(
        `${t.accessDescription}\n\n` +
        `📌 **${t.currentAccess}:** ${currentRole ?? t.disabled}`,
      );

    const removeButton = new ButtonBuilder()
      .setCustomId("permissions_remove_access")
      .setLabel(t.removeAccess)
      .setEmoji("🗑️")
      .setStyle(ButtonStyle.Danger);

    const closeButton = new ButtonBuilder()
      .setCustomId(PERMISSIONS_CLOSE)
      .setLabel(t.cancel)
      .setStyle(ButtonStyle.Secondary);

    await interaction.update({
      embeds: [embed],
      components: [
        new ActionRowBuilder<RoleSelectMenuBuilder>().addComponents(menu),
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          removeButton,
          closeButton,
        ),
      ],
    });
    return;
  }

  if (
    interaction.isRoleSelectMenu?.() &&
    interaction.customId === PERMISSIONS_ACCESS_ROLE_SELECT
  ) {
    if (interaction.user.id !== guild.ownerId) {
      await interaction.reply({
        content: `❌ ${t.ownerOnly}`,
        ephemeral: true,
      });
      return;
    }

    const role = guild.roles.cache.get(interaction.values[0]);

    if (!role) {
      await interaction.reply({
        content: `❌ ${t.roleMissing}`,
        ephemeral: true,
      });
      return;
    }

    if (role.id === guild.id || role.managed) {
      await interaction.reply({
        content: `❌ ${t.everyoneManaged}`,
        ephemeral: true,
      });
      return;
    }

    setPermissionAccessRole(guild.id, role.id);
    await interaction.update(await buildMainPanel(guild, true));
    return;
  }

  if (
    interaction.isButton?.() &&
    interaction.customId === "permissions_remove_access"
  ) {
    if (interaction.user.id !== guild.ownerId) {
      await interaction.reply({
        content: `❌ ${t.ownerOnly}`,
        ephemeral: true,
      });
      return;
    }

    removePermissionAccessRole(guild.id);
    await interaction.update(await buildMainPanel(guild, true));
    return;
  }

  if (
    interaction.isStringSelectMenu?.() &&
    interaction.customId.startsWith(`${PERMISSIONS_CATEGORY_SELECT}:`)
  ) {
    const roleId = interaction.customId.split(":")[1];
    const role = guild.roles.cache.get(roleId);

    if (!role) {
      await interaction.update({
        content: `❌ ${t.roleMissing}`,
        embeds: [],
        components: [],
      });
      return;
    }

    await interaction.update(
      await buildPermissionPanel(guild, role, interaction.values[0]),
    );
    return;
  }

  if (
    interaction.isStringSelectMenu?.() &&
    interaction.customId.startsWith(`${PERMISSIONS_PERMISSION_SELECT}:`)
  ) {
    const [, roleId, category] = interaction.customId.split(":");
    const role = guild.roles.cache.get(roleId);

    if (!role) {
      await interaction.update({
        content: `❌ ${t.roleMissing}`,
        embeds: [],
        components: [],
      });
      return;
    }

    const permission = interaction.values[0] as PermissionId;

    if (!getAllPermissions().includes(permission)) {
      await interaction.reply({
        content: `❌ ${t.permissionMissing}`,
        ephemeral: true,
      });
      return;
    }

    const current = getRolePermissions(guild.id, role.id).includes(permission);

    await setRolePermission(guild, role.id, permission, !current);
    await interaction.update(
      await buildPermissionPanel(guild, role, category),
    );
    return;
  }

  if (
    interaction.isButton?.() &&
    interaction.customId.startsWith(`${PERMISSIONS_VIEW_ALL}:`)
  ) {
    const roleId = interaction.customId.split(":")[1];
    const role = guild.roles.cache.get(roleId);

    if (!role) {
      await interaction.reply({
        content: `❌ ${t.roleMissing}`,
        ephemeral: true,
      });
      return;
    }

    await interaction.update(await buildAllPermissionsPanel(guild, role));
    return;
  }

  if (
    interaction.isButton?.() &&
    interaction.customId.startsWith(`${PERMISSIONS_ENABLE_ALL}:`)
  ) {
    const roleId = interaction.customId.split(":")[1];
    const role = guild.roles.cache.get(roleId);

    if (!role) {
      await interaction.reply({
        content: `❌ ${t.roleMissing}`,
        ephemeral: true,
      });
      return;
    }

    await enableAll(guild, role.id);
    await interaction.update(await buildCategoryPanel(guild, role));
    return;
  }

  if (
    interaction.isButton?.() &&
    interaction.customId.startsWith(`${PERMISSIONS_DISABLE_ALL}:`)
  ) {
    const roleId = interaction.customId.split(":")[1];
    const role = guild.roles.cache.get(roleId);

    if (!role) {
      await interaction.reply({
        content: `❌ ${t.roleMissing}`,
        ephemeral: true,
      });
      return;
    }

    await disableAll(guild, role.id);
    await interaction.update(await buildCategoryPanel(guild, role));
    return;
  }

  if (
    interaction.isButton?.() &&
    interaction.customId.startsWith(`${PERMISSIONS_RESET}:`)
  ) {
    const roleId = interaction.customId.split(":")[1];
    const role = guild.roles.cache.get(roleId);

    if (!role) {
      await interaction.reply({
        content: `❌ ${t.roleMissing}`,
        ephemeral: true,
      });
      return;
    }

    await resetRole(guild, role.id);
    await interaction.update(await buildCategoryPanel(guild, role));
    return;
  }

  if (
    interaction.isButton?.() &&
    interaction.customId.startsWith(`${PERMISSIONS_BACK}:`)
  ) {
    const roleId = interaction.customId.split(":")[1];
    const role = guild.roles.cache.get(roleId);

    if (!role) {
      await interaction.update({
        content: `❌ ${t.roleMissing}`,
        embeds: [],
        components: [],
      });
      return;
    }

    await interaction.update(await buildCategoryPanel(guild, role));
    return;
  }

  if (
    interaction.isButton?.() &&
    interaction.customId === PERMISSIONS_CLOSE
  ) {
    await interaction.update({
      content: `✅ ${t.closed}`,
      embeds: [],
      components: [],
    });
  }
}
