
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  EmbedBuilder,
  PermissionFlagsBits,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  UserSelectMenuBuilder,
  type Guild,
  type GuildMember,
  type OverwriteResolvable,
  type TextChannel,
} from "discord.js";

import { sendTicketLog } from "../logs/index.ts";
import { applyEmbedStyle } from "../embeds/store.ts";
import { getGuildLanguageOrDefault } from "../settings/guild-settings.ts";

import {
  createTicketRecord,
  findOpenTicketByOwner,
  getTicketGuildConfig,
  getTicketLanguage as getStoredTicketLanguage,
} from "./ticket-store.ts";

import type { GuildLanguage } from "../settings/guild-settings.ts";

export const TICKET_PANEL_BUTTON = "ticket_select_type";
export const TICKET_TYPE_MENU = "ticket_type_menu";

export const TICKET_CLAIM_BUTTON = "ticket_claim";
export const TICKET_ADD_MEMBER_BUTTON = "ticket_add_member";
export const TICKET_CLOSE_BUTTON = "ticket_close";
export const TICKET_ADD_MEMBER_MENU = "ticket_add_member_menu";

export const TICKET_TYPES = {
  complaint: {
    ar: { name: "شكوى", description: "تقديم شكوى على عضو أو موقف داخل السيرفر" },
    en: { name: "Complaint", description: "Report a member or an incident in the server" },
    emoji: "📢",
  },
  staff_application: {
    ar: { name: "تقديم إدارة", description: "التقديم على فريق الإدارة" },
    en: { name: "Staff Application", description: "Apply to join the staff team" },
    emoji: "🛡️",
  },
  suggestion: {
    ar: { name: "اقتراح", description: "اقتراح لتطوير السيرفر" },
    en: { name: "Suggestion", description: "Suggest an improvement" },
    emoji: "💡",
  },
  girls_verification: {
    ar: { name: "توثيق بنات", description: "طلب توثيق الحساب كعضوة" },
    en: { name: "Girls Verification", description: "Request account verification" },
    emoji: "👩",
  },
  inquiry: {
    ar: { name: "استفسار", description: "أي سؤال بخصوص السيرفر" },
    en: { name: "Inquiry", description: "Ask a question about the server" },
    emoji: "❓",
  },
} as const;

export type TicketType = keyof typeof TICKET_TYPES;

export function isValidTicketType(type: string): type is TicketType {
  return Object.prototype.hasOwnProperty.call(TICKET_TYPES, type);
}

export function getTicketTypeName(
  type: string,
  language: GuildLanguage,
): string {
  if (!isValidTicketType(type)) {
    return language === "ar" ? "تذكرة" : "Ticket";
  }

  return TICKET_TYPES[type][language].name;
}

function getPanelContent(language: GuildLanguage) {
  if (language === "ar") {
    return {
      title: "🎫 نظام التذاكر",
      description:
        "مرحبًا بك في نظام الدعم.\n" +
        "اختار نوع التذكرة المناسب لطلبك.\n\n" +
        "📢 **الشكاوى** — للإبلاغ عن مشكلة.\n\n" +
        "🛡️ **التقديم للإدارة** — للانضمام لفريق الإدارة.\n\n" +
        "💡 **الاقتراحات** — لتطوير السيرفر.\n\n" +
        "👩 **توثيق البنات** — لطلب توثيق الحساب.\n\n" +
        "❓ **الاستفسارات** — لأي سؤال أو مساعدة.\n\n" +
        "اضغط على الزر بالأسفل للبدء.",
      button: "فتح تذكرة",
      footer: "نظام الدعم",
    };
  }

  return {
    title: "🎫 Support Center",
    description:
      "Welcome to our support center.\n" +
      "Choose the ticket type that best matches your request.\n\n" +
      "📢 **Complaints** — Report a problem.\n\n" +
      "🛡️ **Staff Applications** — Apply to join the staff team.\n\n" +
      "💡 **Suggestions** — Suggest improvements.\n\n" +
      "👩 **Girls Verification** — Request account verification.\n\n" +
      "❓ **Inquiries** — Ask questions or request help.",
    button: "Open a Ticket",
    footer: "Support System",
  };
}

export async function sendTicketPanel(channel: TextChannel) {
  const language = await getGuildLanguageOrDefault(channel.guild.id);
  const content = getPanelContent(language);

  const embed = applyEmbedStyle(
    channel.guild.id,
    "ticket-panel",
    new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle(content.title)
      .setDescription(content.description)
      .setFooter({
        text: `${channel.guild.name} System • ${content.footer}`,
      })
      .setTimestamp(),
    { server: channel.guild.name },
  );

  const button = new ButtonBuilder()
    .setCustomId(TICKET_PANEL_BUTTON)
    .setLabel(content.button)
    .setEmoji("🎫")
    .setStyle(ButtonStyle.Primary);

  await channel.send({
    embeds: [embed],
    components: [
      new ActionRowBuilder<ButtonBuilder>().addComponents(button),
    ],
  });
}

export function createTicketTypeMenu(language: GuildLanguage) {
  const menu = new StringSelectMenuBuilder()
    .setCustomId(TICKET_TYPE_MENU)
    .setPlaceholder(
      language === "ar"
        ? "🎫 اختار نوع التذكرة"
        : "🎫 Choose a ticket type",
    );

  for (const [value, data] of Object.entries(TICKET_TYPES)) {
    const localized = data[language];

    menu.addOptions(
      new StringSelectMenuOptionBuilder()
        .setLabel(localized.name)
        .setDescription(localized.description)
        .setEmoji(data.emoji)
        .setValue(value),
    );
  }

  return new ActionRowBuilder<StringSelectMenuBuilder>()
    .addComponents(menu);
}

export function createTicketLanguageMenu(language: GuildLanguage) {
  const menu = new StringSelectMenuBuilder()
    .setCustomId(TICKET_TYPE_MENU)
    .setPlaceholder(
      language === "ar"
        ? "🌐 اختار لغة التذكرة"
        : "🌐 Choose the ticket language",
    )
    .addOptions(
      new StringSelectMenuOptionBuilder()
        .setLabel("العربية")
        .setDescription("استخدم العربية داخل هذه التذكرة")
        .setEmoji("🇪🇬")
        .setValue("language_ar"),
      new StringSelectMenuOptionBuilder()
        .setLabel("English")
        .setDescription("Use English inside this ticket")
        .setEmoji("🇬🇧")
        .setValue("language_en"),
    );

  return new ActionRowBuilder<StringSelectMenuBuilder>()
    .addComponents(menu);
}

export function createTicketButtons(
  language: GuildLanguage,
  claimedBy?: string,
) {
  const labels = language === "ar"
    ? {
        claim: claimedBy ? "فك الاستلام" : "استلام التذكرة",
        add: "إدارة الأعضاء",
        close: "إغلاق التذكرة",
      }
    : {
        claim: claimedBy ? "Unclaim Ticket" : "Claim Ticket",
        add: "Manage Members",
        close: "Close Ticket",
      };

  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(TICKET_CLAIM_BUTTON)
      .setLabel(labels.claim)
      .setEmoji(claimedBy ? "↩️" : "🙋")
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId(TICKET_ADD_MEMBER_BUTTON)
      .setLabel(labels.add)
      .setEmoji("👥")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId(TICKET_CLOSE_BUTTON)
      .setLabel(labels.close)
      .setEmoji("🔒")
      .setStyle(ButtonStyle.Danger),
  );
}

export function createAddMemberMenu(language: GuildLanguage) {
  const menu = new UserSelectMenuBuilder()
    .setCustomId(TICKET_ADD_MEMBER_MENU)
    .setPlaceholder(
      language === "ar"
        ? "👤 اختار العضو"
        : "👤 Choose a member",
    )
    .setMinValues(1)
    .setMaxValues(1);

  return new ActionRowBuilder<UserSelectMenuBuilder>()
    .addComponents(menu);
}

export function createTicketManagementMenu(
  language: GuildLanguage,
  closed = false,
) {
  const menu = new StringSelectMenuBuilder()
    .setCustomId(TICKET_TYPE_MENU)
    .setPlaceholder(
      language === "ar"
        ? "إدارة التذكرة"
        : "Manage ticket",
    );

  if (closed) {
    menu.addOptions(
      new StringSelectMenuOptionBuilder()
        .setLabel(language === "ar" ? "إعادة فتح التذكرة" : "Reopen Ticket")
        .setValue("ticket_reopen")
        .setEmoji("🔓"),
      new StringSelectMenuOptionBuilder()
        .setLabel(language === "ar" ? "حذف التذكرة" : "Delete Ticket")
        .setValue("ticket_delete")
        .setEmoji("🗑️"),
    );
  } else {
    menu.addOptions(
      new StringSelectMenuOptionBuilder()
        .setLabel(language === "ar" ? "إضافة عضو" : "Add Member")
        .setValue("ticket_add")
        .setEmoji("➕"),
      new StringSelectMenuOptionBuilder()
        .setLabel(language === "ar" ? "إزالة عضو" : "Remove Member")
        .setValue("ticket_remove")
        .setEmoji("➖"),
    );
  }

  return new ActionRowBuilder<StringSelectMenuBuilder>()
    .addComponents(menu);
}

export function createTicketDeleteConfirmation(language: GuildLanguage) {
  const menu = new StringSelectMenuBuilder()
    .setCustomId(TICKET_TYPE_MENU)
    .setPlaceholder(
      language === "ar"
        ? "تأكيد حذف التذكرة"
        : "Confirm ticket deletion",
    )
    .addOptions(
      new StringSelectMenuOptionBuilder()
        .setLabel(language === "ar" ? "نعم، احذف التذكرة" : "Yes, delete ticket")
        .setValue("ticket_delete_confirm")
        .setEmoji("🗑️"),
      new StringSelectMenuOptionBuilder()
        .setLabel(language === "ar" ? "إلغاء" : "Cancel")
        .setValue("ticket_delete_cancel")
        .setEmoji("❌"),
    );

  return new ActionRowBuilder<StringSelectMenuBuilder>()
    .addComponents(menu);
}

export async function getChannelTicketLanguage(
  channelId: string,
  topic?: string | null,
  guildId?: string,
): Promise<GuildLanguage> {
  const topicLanguage = topic?.match(/ticket-language:(ar|en)/)?.[1];

  if (topicLanguage === "ar" || topicLanguage === "en") {
    return topicLanguage;
  }

  const storedLanguage = await getStoredTicketLanguage(channelId);

  if (storedLanguage) return storedLanguage;
  if (guildId) return getGuildLanguageOrDefault(guildId);

  return "en";
}

async function sendConfiguredTicketLog(
  guild: Guild,
  config: Awaited<ReturnType<typeof getTicketGuildConfig>>,
  language: GuildLanguage,
  title: string,
  channel: TextChannel,
  member: GuildMember,
  typeName: string,
) {
  if (config.logChannelId) {
    const configuredChannel = await guild.channels.fetch(
      config.logChannelId,
    ).catch(() => null);

    if (
      configuredChannel?.type === ChannelType.GuildText &&
      configuredChannel.isSendable()
    ) {
      const embed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle(`🎫 ${title}`)
        .addFields(
          {
            name: language === "ar" ? "🎫 التذكرة" : "🎫 Ticket",
            value: `${channel} (\`${channel.id}\`)`,
            inline: true,
          },
          {
            name: language === "ar" ? "👤 العضو" : "👤 Member",
            value: `${member} (\`${member.id}\`)`,
            inline: true,
          },
          {
            name: language === "ar" ? "📂 النوع" : "📂 Type",
            value: typeName,
          },
        )
        .setFooter({ text: `${guild.name} System` })
        .setTimestamp();

      await configuredChannel.send({ embeds: [embed] });
      return;
    }
  }

  await sendTicketLog(
    guild,
    title,
    `${channel} (\`${channel.id}\`)`,
    member.toString(),
  );
}

export async function createTicket(
  guild: Guild,
  member: GuildMember,
  ticketType: string,
  language: GuildLanguage,
) {
  if (!isValidTicketType(ticketType)) {
    throw new Error(`Invalid ticket type: ${ticketType}`);
  }

  const existingRecord = await findOpenTicketByOwner(guild.id, member.id);

  if (existingRecord) {
    const existingChannel = await guild.channels.fetch(
      existingRecord.channelId,
    ).catch(() => null);

    if (existingChannel) return existingChannel;
  }

  const existingChannel = guild.channels.cache.find(
    (channel) =>
      channel.type === ChannelType.GuildText &&
      channel.topic?.includes(`ticket-owner:${member.id}`),
  );

  if (existingChannel) return existingChannel;

  const config = await getTicketGuildConfig(guild.id);
  const typeName = getTicketTypeName(ticketType, language);
  const channelName =
    `ticket-${member.user.username.toLowerCase()
      .replace(/[^a-z0-9-_]/g, "")
      .slice(0, 20) || member.id.slice(-6)}`;

  const botMember = guild.members.me;

  if (!botMember) {
    throw new Error("Bot member is not available in this guild.");
  }

  const permissionOverwrites: OverwriteResolvable[] = [
    {
      id: guild.roles.everyone.id,
      deny: [PermissionFlagsBits.ViewChannel],
    },
    {
      id: member.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.AttachFiles,
        PermissionFlagsBits.EmbedLinks,
      ],
    },
    {
      id: botMember.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.ManageChannels,
        PermissionFlagsBits.ManageMessages,
        PermissionFlagsBits.AttachFiles,
        PermissionFlagsBits.EmbedLinks,
      ],
    },
  ];

  let managerRoleId: string | undefined;

  if (config.staffRoleId) {
    const staffRole = await guild.roles.fetch(config.staffRoleId)
      .catch(() => null);

    if (staffRole) {
      managerRoleId = staffRole.id;

      permissionOverwrites.push({
        id: staffRole.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory,
          PermissionFlagsBits.AttachFiles,
          PermissionFlagsBits.EmbedLinks,
        ],
      });
    }
  }

  const channel = await guild.channels.create({
    name: channelName,
    type: ChannelType.GuildText,
    parent: config.categoryId || undefined,
    topic:
      `ticket-owner:${member.id} ` +
      `ticket-type:${ticketType} ` +
      `ticket-language:${language}`,
    permissionOverwrites,
  });

  try {
    await createTicketRecord({
      guildId: guild.id,
      channelId: channel.id,
      ownerId: member.id,
      type: ticketType,
      language,
      status: "open",
    });
  } catch (error) {
    await channel.delete("Ticket record could not be saved").catch(() => null);
    throw error;
  }

  const description = language === "ar"
    ? `**👤 صاحب التذكرة:** ${member}\n` +
      `**📂 النوع:** ${typeName}\n` +
      "**🌐 اللغة:** العربية\n\n" +
      "أهلًا بيك في تذكرتك. اكتب طلبك بالتفصيل، وفريق الإدارة هيتابع معاك.\n\n" +
      "🙋 يقدر أحد أفراد الإدارة يستلم التذكرة.\n" +
      "👥 تقدر تطلب إضافة أو إزالة عضو.\n" +
      "🔒 استخدم زر الإغلاق لما يتم حل الموضوع."
    : `**👤 Ticket Owner:** ${member}\n` +
      `**📂 Type:** ${typeName}\n` +
      "**🌐 Language:** English\n\n" +
      "Welcome to your ticket. Describe your request in detail and staff will assist you.\n\n" +
      "🙋 A staff member can claim this ticket.\n" +
      "👥 Members can be added or removed by staff.\n" +
      "🔒 Use the close button when your issue is resolved.";

  const embed = applyEmbedStyle(
    guild.id,
    "ticket-open",
    new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle(`🎫 ${typeName}`)
      .setDescription(description)
      .setThumbnail(member.displayAvatarURL({
        extension: "png",
        size: 256,
      }))
      .setFooter({ text: `${guild.name} System` })
      .setTimestamp(),
    {
      member: member.toString(),
      ticket: typeName,
      channel: channel.toString(),
    },
  );

  await channel.send({
    content: managerRoleId
      ? `${member} <@&${managerRoleId}>`
      : `${member}`,
    embeds: [embed],
    components: [createTicketButtons(language)],
    allowedMentions: {
      users: [member.id],
      roles: managerRoleId ? [managerRoleId] : [],
    },
  });

  await sendConfiguredTicketLog(
    guild,
    config,
    language,
    language === "ar" ? "تم إنشاء تذكرة" : "Ticket Created",
    channel,
    member,
    typeName,
  );

  return channel;
}
