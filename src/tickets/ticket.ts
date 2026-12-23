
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

const TICKET_TYPES = {
  complaint: {
    ar: {
      name: "شكوى",
      description: "تقديم شكوى على عضو أو موقف داخل السيرفر",
    },
    en: {
      name: "Complaint",
      description: "Report a member or an incident in the server",
    },
    emoji: "📢",
  },
  staff_application: {
    ar: {
      name: "تقديم إدارة",
      description: "التقديم على رتبة أو فريق الإدارة",
    },
    en: {
      name: "Staff Application",
      description: "Apply to join the server staff team",
    },
    emoji: "🛡️",
  },
  suggestion: {
    ar: {
      name: "اقتراح",
      description: "اقتراح لتطوير السيرفر أو إضافة شيء جديد",
    },
    en: {
      name: "Suggestion",
      description: "Suggest an improvement or a new feature",
    },
    emoji: "💡",
  },
  girls_verification: {
    ar: {
      name: "توثيق بنات",
      description: "فتح تذكرة لتوثيق الحساب كعضوة",
    },
    en: {
      name: "Girls Verification",
      description: "Open a ticket for account verification",
    },
    emoji: "👩",
  },
  inquiry: {
    ar: {
      name: "استفسار",
      description: "أي سؤال أو استفسار بخصوص السيرفر",
    },
    en: {
      name: "Inquiry",
      description: "Ask a question about the server",
    },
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
        "اختار نوع التذكرة المناسب لطلبك، وفريق الإدارة هيساعدك.\n\n" +
        "━━━━━━━━━━━━━━━━━━━━\n\n" +
        "📢 **الشكاوى**\n" +
        "للإبلاغ عن عضو أو موقف يحتاج تدخل الإدارة.\n\n" +
        "🛡️ **التقديم للإدارة**\n" +
        "للتقديم والانضمام إلى فريق الإدارة.\n\n" +
        "💡 **الاقتراحات**\n" +
        "لمشاركة أفكارك واقتراحاتك لتطوير السيرفر.\n\n" +
        "👩 **توثيق البنات**\n" +
        "لطلب توثيق الحساب كعضوة.\n\n" +
        "❓ **الاستفسارات**\n" +
        "لأي سؤال أو مساعدة بخصوص السيرفر.\n\n" +
        "━━━━━━━━━━━━━━━━━━━━\n\n" +
        "🎫 اضغط على الزر بالأسفل للبدء.\n" +
        "⚠️ من فضلك افتح تذكرة واحدة فقط لكل موضوع.",
      button: "فتح تذكرة",
      footer: "نظام الدعم",
    };
  }

  return {
    title: "🎫 Support Center",
    description:
      "Welcome to our support center.\n" +
      "Choose the ticket type that best matches your request.\n\n" +
      "━━━━━━━━━━━━━━━━━━━━\n\n" +
      "📢 **Complaints**\n" +
      "Report a member or an incident that needs staff attention.\n\n" +
      "🛡️ **Staff Applications**\n" +
      "Apply to join the server staff team.\n\n" +
      "💡 **Suggestions**\n" +
      "Share ideas to improve the server.\n\n" +
      "👩 **Girls Verification**\n" +
      "Request account verification.\n\n" +
      "❓ **Inquiries**\n" +
      "Ask questions or request help regarding the server.\n\n" +
      "━━━━━━━━━━━━━━━━━━━━\n\n" +
      "🎫 Press the button below to get started.\n" +
      "⚠️ Please open only one ticket per issue.",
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
    {
      server: channel.guild.name,
    },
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
        claim: claimedBy ? "فك استلام التذكرة" : "استلام التذكرة",
        add: "إضافة عضو",
        close: "إغلاق التذكرة",
      }
    : {
        claim: claimedBy ? "Unclaim Ticket" : "Claim Ticket",
        add: "Add Member",
        close: "Close Ticket",
      };

  const claimButton = new ButtonBuilder()
    .setCustomId(TICKET_CLAIM_BUTTON)
    .setLabel(labels.claim)
    .setEmoji(claimedBy ? "↩️" : "🙋")
    .setStyle(ButtonStyle.Primary);

  const addMemberButton = new ButtonBuilder()
    .setCustomId(TICKET_ADD_MEMBER_BUTTON)
    .setLabel(labels.add)
    .setEmoji("➕")
    .setStyle(ButtonStyle.Secondary);

  const closeButton = new ButtonBuilder()
    .setCustomId(TICKET_CLOSE_BUTTON)
    .setLabel(labels.close)
    .setEmoji("🔒")
    .setStyle(ButtonStyle.Danger);

  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    claimButton,
    addMemberButton,
    closeButton,
  );
}

export function createAddMemberMenu(language: GuildLanguage) {
  const menu = new UserSelectMenuBuilder()
    .setCustomId(TICKET_ADD_MEMBER_MENU)
    .setPlaceholder(
      language === "ar"
        ? "👤 اختار العضو اللي عايز تضيفه"
        : "👤 Choose the member to add",
    )
    .setMinValues(1)
    .setMaxValues(1);

  return new ActionRowBuilder<UserSelectMenuBuilder>()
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

  if (storedLanguage) {
    return storedLanguage;
  }

  if (guildId) {
    return getGuildLanguageOrDefault(guildId);
  }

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
      configuredChannel.isTextBased() &&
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
        .setFooter({
          text: `${guild.name} System`,
        })
        .setTimestamp();

      await configuredChannel.send({ embeds: [embed] });
      return;
    }
  }

  await sendTicketLog(
    guild,
    language === "ar" ? "تم إنشاء تذكرة" : "Ticket Created",
    `${channel} (\`${channel.id}\`)`,
    member.toString(),
    undefined,
    language === "ar" ? `النوع: ${typeName}` : `Type: ${typeName}`,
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

    if (existingChannel) {
      return existingChannel;
    }
  }

  const existingChannel = guild.channels.cache.find(
    (channel) =>
      channel.type === ChannelType.GuildText &&
      channel.topic?.includes(`ticket-owner:${member.id}`),
  );

  if (existingChannel) {
    return existingChannel;
  }

  const config = await getTicketGuildConfig(guild.id);
  const typeName = getTicketTypeName(ticketType, language);

  const channelName =
    `ticket-${member.user.username
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, "")
      .slice(0, 20) || member.id.slice(-6)}`;

  const botMember = guild.members.me;

  if (!botMember) {
    throw new Error("Bot member is not available in this guild.");
  }

  const permissionOverwrites = [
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
    const staffRole = await guild.roles.fetch(
      config.staffRoleId,
    ).catch(() => null);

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
      `**📂 نوع التذكرة:** ${typeName}\n` +
      "**🌐 اللغة:** العربية\n\n" +
      "━━━━━━━━━━━━━━━━━━━━\n\n" +
      "أهلًا بيك في تذكرتك.\n" +
      "اكتب طلبك أو مشكلتك بالتفصيل، وفريق الإدارة هيتابع معاك.\n\n" +
      "🙋 يقدر أحد أفراد الإدارة يستلم التذكرة.\n" +
      "➕ تقدر تطلب إضافة عضو آخر عند الحاجة.\n" +
      "🔒 استخدم زر الإغلاق لما يتم حل الموضوع."
    : `**👤 Ticket Owner:** ${member}\n` +
      `**📂 Ticket Type:** ${typeName}\n` +
      "**🌐 Language:** English\n\n" +
      "━━━━━━━━━━━━━━━━━━━━\n\n" +
      "Welcome to your ticket.\n" +
      "Describe your request or issue in detail and our staff team will assist you.\n\n" +
      "🙋 A staff member can claim this ticket.\n" +
      "➕ You can request another member to be added when needed.\n" +
      "🔒 Use the close button when your issue is resolved.";

  const embed = applyEmbedStyle(
    guild.id,
    "ticket-open",
    new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle(`🎫 ${typeName}`)
      .setDescription(description)
      .setThumbnail(
        member.displayAvatarURL({
          extension: "png",
          size: 256,
        }),
      )
      .setFooter({
        text: `${guild.name} System`,
      })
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
