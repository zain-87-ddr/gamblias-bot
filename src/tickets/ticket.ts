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
  getTicketLanguage as getStoredTicketLanguage,
  setTicketLanguage,
} from "./ticket-store.ts";

import type { GuildLanguage } from "../settings/guild-settings.ts";

export const TICKET_PANEL_BUTTON = "ticket_select_type";
export const TICKET_TYPE_MENU = "ticket_type_menu";

export const TICKET_CLAIM_BUTTON = "ticket_claim";
export const TICKET_ADD_MEMBER_BUTTON = "ticket_add_member";
export const TICKET_CLOSE_BUTTON = "ticket_close";

export const TICKET_ADD_MEMBER_MENU = "ticket_add_member_menu";

const TICKET_CATEGORY_ID = "";
const TICKET_STAFF_ROLE_ID = "";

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

export function getTicketTypeName(
  type: string,
  language: GuildLanguage,
): string {
  if (!(type in TICKET_TYPES)) {
    return language === "ar" ? "تذكرة" : "Ticket";
  }

  const ticketType = TICKET_TYPES[type as TicketType];

  return ticketType[language].name;
}

function getPanelContent(language: GuildLanguage) {
  if (language === "ar") {
    return {
      title: "🎫 نظام التذاكر",
      description:
        "قبل ما تفتح تذكرة، اختار النوع المناسب لمشكلتك عشان نقدر نساعدك بشكل أسرع.\n\n" +
        "### 📢 شكوى\n" +
        "لو عندك شكوى على عضو أو موقف حصل داخل السيرفر وتحتاج تدخل الإدارة.\n\n" +
        "### 🛡️ تقديم إدارة\n" +
        "لو حابب تقدم على رتبة إدارية أو تنضم لفريق الإدارة.\n\n" +
        "### 💡 اقتراح\n" +
        "عندك فكرة أو اقتراح لتطوير السيرفر أو إضافة حاجة جديدة؟ شاركنا بيها هنا.\n\n" +
        "### 👩 توثيق بنات\n" +
        "لو محتاجة توثيق حسابك كعضوة، افتحي تذكرة من النوع ده.\n\n" +
        "### ❓ استفسار\n" +
        "لو عندك أي سؤال أو محتاج تعرف حاجة بخصوص السيرفر، افتح تذكرة من النوع ده.\n\n" +
        "> 🎫 اختار نوع التذكرة من الزر الموجود بالأسفل.\n" +
        "> ⚠️ من فضلك افتح تذكرة واحدة فقط للموضوع الواحد.",
      button: "اختيار نوع التذكرة",
      footer: "نظام التذاكر",
    };
  }

  return {
    title: "🎫 Ticket System",
    description:
      "Choose the ticket type that best matches your request so our team can help you efficiently.\n\n" +
      "### 📢 Complaint\n" +
      "Report a member or an incident that needs staff attention.\n\n" +
      "### 🛡️ Staff Application\n" +
      "Apply to join the server staff team.\n\n" +
      "### 💡 Suggestion\n" +
      "Share an idea to improve the server or add something new.\n\n" +
      "### 👩 Girls Verification\n" +
      "Open a ticket for account verification.\n\n" +
      "### ❓ Inquiry\n" +
      "Ask any question about the server.\n\n" +
      "> 🎫 Select a ticket type using the button below.\n" +
      "> ⚠️ Please open only one ticket for each issue.",
    button: "Choose Ticket Type",
    footer: "Ticket System",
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
        text: `${channel.guild.name} • ${content.footer}`,
      }),
    {
      server: channel.guild.name,
    },
  );

  const button = new ButtonBuilder()
    .setCustomId(TICKET_PANEL_BUTTON)
    .setLabel(content.button)
    .setEmoji("🎫")
    .setStyle(ButtonStyle.Primary);

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(button);

  await channel.send({
    embeds: [embed],
    components: [row],
  });
}

export function createTicketTypeMenu(language: GuildLanguage) {
  const menu = new StringSelectMenuBuilder()
    .setCustomId(TICKET_TYPE_MENU)
    .setPlaceholder(
      language === "ar"
        ? "🎫 اختر نوع التذكرة"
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

  return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu);
}

export function createTicketLanguageMenu(
  defaultLanguage: GuildLanguage,
) {
  const menu = new StringSelectMenuBuilder()
    .setCustomId(TICKET_TYPE_MENU)
    .setPlaceholder(
      defaultLanguage === "ar"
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
        .setDescription("Use English in this ticket")
        .setEmoji("🇬🇧")
        .setValue("language_en"),
    );

  return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu);
}

export function createTicketButtons(language: GuildLanguage) {
  const labels = language === "ar"
    ? {
        claim: "استلام التذكرة",
        add: "إضافة عضو",
        close: "قفل التذكرة",
      }
    : {
        claim: "Claim Ticket",
        add: "Add Member",
        close: "Close Ticket",
      };

  const claimButton = new ButtonBuilder()
    .setCustomId(TICKET_CLAIM_BUTTON)
    .setLabel(labels.claim)
    .setEmoji("🙋")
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
        ? "👤 اختر العضو الذي تريد إضافته للتذكرة"
        : "👤 Choose the member to add to this ticket",
    )
    .setMinValues(1)
    .setMaxValues(1);

  return new ActionRowBuilder<UserSelectMenuBuilder>().addComponents(menu);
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

export async function createTicket(
  guild: Guild,
  member: GuildMember,
  ticketType: string,
  language: GuildLanguage,
) {
  const existingTicket = guild.channels.cache.find(
    (channel) =>
      channel.type === ChannelType.GuildText &&
      channel.topic?.includes(`ticket-owner:${member.id}`),
  );

  if (existingTicket) {
    return existingTicket;
  }

  const typeName = getTicketTypeName(ticketType, language);

  const channelName = `ticket-${member.user.username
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
      ],
    },
  ];

  if (TICKET_STAFF_ROLE_ID) {
    permissionOverwrites.push({
      id: TICKET_STAFF_ROLE_ID,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
      ],
    });
  }

  const channel = await guild.channels.create({
    name: channelName,
    type: ChannelType.GuildText,
    parent: TICKET_CATEGORY_ID || undefined,
    topic:
      `ticket-owner:${member.id} ` +
      `ticket-type:${ticketType} ` +
      `ticket-language:${language}`,
    permissionOverwrites,
  });

  await setTicketLanguage(channel.id, language);

  const description = language === "ar"
    ? `**👤 صاحب التذكرة:** ${member}\n` +
      `**📂 نوع التذكرة:** ${typeName}\n` +
      `**🌐 اللغة:** العربية\n\n` +
      "اكتب مشكلتك أو طلبك بالتفصيل، وسيقوم أحد أفراد الإدارة بمساعدتك.\n\n" +
      "🙋 يمكن لأحد أفراد الإدارة استلام التذكرة.\n" +
      "➕ يمكن للإدارة إضافة عضو آخر للتذكرة عند الحاجة.\n" +
      "🔒 يمكن للإدارة قفل التذكرة بعد انتهاء الموضوع."
    : `**👤 Ticket Owner:** ${member}\n` +
      `**📂 Ticket Type:** ${typeName}\n` +
      `**🌐 Language:** English\n\n` +
      "Describe your issue or request in detail. A staff member will assist you.\n\n" +
      "🙋 A staff member can claim this ticket.\n" +
      "➕ Staff can add another member when needed.\n" +
      "🔒 Staff can close the ticket when the issue is resolved.";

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
      .setTimestamp(),
    {
      member: member.toString(),
      ticket: typeName,
      channel: channel.toString(),
    },
  );

  await channel.send({
    content: `${member}`,
    embeds: [embed],
    components: [createTicketButtons(language)],
  });

  await sendTicketLog(
    guild,
    language === "ar" ? "تم إنشاء تذكرة" : "Ticket Created",
    `${channel} (\`${channel.id}\`)`,
    member.toString(),
    undefined,
    language === "ar"
      ? `النوع: ${typeName}`
      : `Type: ${typeName}`,
  );

  return channel;
}
