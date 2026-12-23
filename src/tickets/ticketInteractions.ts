import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  type ButtonInteraction,
  type GuildMember,
  type StringSelectMenuInteraction,
  type UserSelectMenuInteraction,
} from "discord.js";

import { hasBotPermission } from "../permissions/permissions.ts";
import { sendTicketLog } from "../logs/index.ts";
import { getGuildLanguageOrDefault } from "../settings/guild-settings.ts";

import {
  TICKET_PANEL_BUTTON,
  TICKET_TYPE_MENU,
  TICKET_CLAIM_BUTTON,
  TICKET_ADD_MEMBER_BUTTON,
  TICKET_CLOSE_BUTTON,
  TICKET_ADD_MEMBER_MENU,
  createAddMemberMenu,
  createTicketTypeMenu,
  createTicketLanguageMenu,
  createTicketButtons,
  createTicket,
  getChannelTicketLanguage,
} from "./ticket.ts";

import {
  getTicketRecord,
  updateTicketRecord,
} from "./ticket-store.ts";

import type { GuildLanguage } from "../settings/guild-settings.ts";

const pendingTicketTypes = new Map<string, string>();

function pendingKey(guildId: string, userId: string) {
  return `${guildId}:${userId}`;
}

function hasTicketPermission(member: GuildMember) {
  return hasBotPermission(
    member.guild.id,
    member,
    "management.tickets",
  );
}

function getMessages(language: GuildLanguage) {
  if (language === "ar") {
    return {
      chooseType: "🎫 اختار نوع التذكرة من القائمة بالأسفل.",
      chooseLanguage: "🌐 اختار اللغة اللي تحب تستخدمها داخل التذكرة.",
      permission: "❌ مش مسموح لك تستخدم صلاحية إدارة التذاكر.",
      claimed: (user: string) => `🙋 **تم استلام التذكرة بواسطة ${user}.**`,
      unclaimed: "↩️ **تم إلغاء استلام التذكرة.**",
      alreadyClaimed: (user: string) => `⚠️ التذكرة مستلمة بالفعل بواسطة ${user}.`,
      addMember: "👤 اختار العضو اللي عايز تضيفه للتذكرة.",
      confirmClose: "🔒 هل أنت متأكد من إغلاق التذكرة؟",
      confirm: "تأكيد الإغلاق",
      cancel: "إلغاء",
      cancelled: "❌ تم إلغاء عملية الإغلاق.",
      closing: "🔒 جاري إغلاق التذكرة...",
      closedLog: "تم إغلاق تذكرة",
      unknownType: "❌ نوع التذكرة غير معروف.",
      created: (channel: string) => `✅ تم إنشاء التذكرة: ${channel}`,
      duplicate: (channel: string) => `⚠️ عندك تذكرة مفتوحة بالفعل: ${channel}`,
      createError: "❌ حصل خطأ أثناء إنشاء التذكرة.",
      notFound: "❌ مش قادر أوصل للتذكرة.",
      added: (user: string) => `✅ تم إضافة ${user} للتذكرة.`,
      addedNotice: (user: string, moderator: string) =>
        `➕ تم إضافة ${user} للتذكرة بواسطة ${moderator}.`,
      addError: "❌ حصل خطأ أثناء إضافة العضو.",
      ownerOnlyClose: "❌ صاحب التذكرة أو فريق الإدارة فقط يقدر يقفل التذكرة.",
      notTicket: "❌ القناة دي مش تذكرة مسجلة.",
      closeFailed: "❌ حصل خطأ أثناء إغلاق التذكرة.",
    };
  }

  return {
    chooseType: "🎫 Choose a ticket type from the menu below.",
    chooseLanguage: "🌐 Choose the language you want to use inside this ticket.",
    permission: "❌ You don't have permission to manage tickets.",
    claimed: (user: string) => `🙋 **This ticket was claimed by ${user}.**`,
    unclaimed: "↩️ **Ticket claim has been removed.**",
    alreadyClaimed: (user: string) => `⚠️ This ticket is already claimed by ${user}.`,
    addMember: "👤 Choose the member you want to add to this ticket.",
    confirmClose: "🔒 Are you sure you want to close this ticket?",
    confirm: "Confirm Close",
    cancel: "Cancel",
    cancelled: "❌ Ticket closure cancelled.",
    closing: "🔒 Closing ticket...",
    closedLog: "Ticket Closed",
    unknownType: "❌ Unknown ticket type.",
    created: (channel: string) => `✅ Ticket created: ${channel}`,
    duplicate: (channel: string) => `⚠️ You already have an open ticket: ${channel}`,
    createError: "❌ An error occurred while creating the ticket.",
    notFound: "❌ I couldn't find this ticket.",
    added: (user: string) => `✅ Added ${user} to the ticket.`,
    addedNotice: (user: string, moderator: string) =>
      `➕ ${user} was added to the ticket by ${moderator}.`,
    addError: "❌ An error occurred while adding the member.",
    ownerOnlyClose: "❌ Only the ticket owner or staff can close this ticket.",
    notTicket: "❌ This channel is not a registered ticket.",
    closeFailed: "❌ An error occurred while closing the ticket.",
  };
}

function isTicketOwner(member: GuildMember, ownerId: string) {
  return member.id === ownerId;
}

export async function handleTicketButton(interaction: ButtonInteraction) {
  if (!interaction.guild) return;

  const guild = interaction.guild;
  const guildLanguage = await getGuildLanguageOrDefault(guild.id);

  if (interaction.customId === TICKET_PANEL_BUTTON) {
    await interaction.reply({
      content: getMessages(guildLanguage).chooseType,
      components: [createTicketTypeMenu(guildLanguage)],
      ephemeral: true,
    });
    return;
  }

  const channel = interaction.channel;

  if (!channel || !channel.isTextBased()) {
    await interaction.reply({
      content: getMessages(guildLanguage).notFound,
      ephemeral: true,
    });
    return;
  }

  const language = await getChannelTicketLanguage(
    channel.id,
    "topic" in channel ? channel.topic : null,
    guild.id,
  );

  const messages = getMessages(language);
  const member = interaction.member as GuildMember;
  const ticket = await getTicketRecord(channel.id);

  if (
    interaction.customId === TICKET_CLOSE_BUTTON ||
    interaction.customId === "ticket_close_confirm" ||
    interaction.customId === "ticket_close_cancel"
  ) {
    if (!ticket) {
      await interaction.reply({
        content: messages.notTicket,
        ephemeral: true,
      });
      return;
    }

    const allowed =
      isTicketOwner(member, ticket.ownerId) ||
      hasTicketPermission(member);

    if (!allowed) {
      await interaction.reply({
        content: messages.ownerOnlyClose,
        ephemeral: true,
      });
      return;
    }

    if (interaction.customId === TICKET_CLOSE_BUTTON) {
      const confirmButton = new ButtonBuilder()
        .setCustomId("ticket_close_confirm")
        .setLabel(messages.confirm)
        .setEmoji("✅")
        .setStyle(ButtonStyle.Danger);

      const cancelButton = new ButtonBuilder()
        .setCustomId("ticket_close_cancel")
        .setLabel(messages.cancel)
        .setEmoji("❌")
        .setStyle(ButtonStyle.Secondary);

      await interaction.reply({
        content: messages.confirmClose,
        components: [
          new ActionRowBuilder<ButtonBuilder>().addComponents(
            confirmButton,
            cancelButton,
          ),
        ],
        ephemeral: true,
      });
      return;
    }

    if (interaction.customId === "ticket_close_cancel") {
      await interaction.update({
        content: messages.cancelled,
        components: [],
      });
      return;
    }

    try {
      await updateTicketRecord(channel.id, {
        status: "closed",
      });

      await sendTicketLog(
        guild,
        messages.closedLog,
        `#${channel.name} (\`${channel.id}\`)`,
        `<@${ticket.ownerId}>`,
        interaction.user.toString(),
      );

      await interaction.update({
        content: messages.closing,
        components: [],
      });

      setTimeout(async () => {
        try {
          await channel.delete("Ticket closed");
        } catch (error) {
          console.error("Could not close ticket channel:", error);
        }
      }, 3000);
    } catch (error) {
      console.error("Could not close ticket:", error);

      await interaction.update({
        content: messages.closeFailed,
        components: [],
      });
    }

    return;
  }

  if (!hasTicketPermission(member)) {
    await interaction.reply({
      content: messages.permission,
      ephemeral: true,
    });
    return;
  }

  if (!ticket) {
    await interaction.reply({
      content: messages.notTicket,
      ephemeral: true,
    });
    return;
  }

  if (interaction.customId === TICKET_CLAIM_BUTTON) {
    const latestTicket = await getTicketRecord(channel.id);

    if (!latestTicket) {
      await interaction.reply({
        content: messages.notTicket,
        ephemeral: true,
      });
      return;
    }

    if (latestTicket.claimedBy) {
      if (latestTicket.claimedBy !== interaction.user.id) {
        await interaction.reply({
          content: messages.alreadyClaimed(
            `<@${latestTicket.claimedBy}>`,
          ),
          ephemeral: true,
        });
        return;
      }

      await updateTicketRecord(channel.id, {
        status: "open",
        claimedBy: undefined,
      });

      await interaction.update({
        content: messages.unclaimed,
        components: [createTicketButtons(language)],
      });

      await sendTicketLog(
        guild,
        language === "ar"
          ? "تم إلغاء استلام التذكرة"
          : "Ticket Unclaimed",
        `${channel}`,
        undefined,
        interaction.user.toString(),
      );
      return;
    }

    await updateTicketRecord(channel.id, {
      status: "claimed",
      claimedBy: interaction.user.id,
    });

    await interaction.update({
      content: messages.claimed(interaction.user.toString()),
      components: [
        createTicketButtons(language, interaction.user.id),
      ],
    });

    await sendTicketLog(
      guild,
      language === "ar" ? "تم استلام تذكرة" : "Ticket Claimed",
      `${channel}`,
      undefined,
      interaction.user.toString(),
    );
    return;
  }

  if (interaction.customId === TICKET_ADD_MEMBER_BUTTON) {
    await interaction.reply({
      content: messages.addMember,
      components: [createAddMemberMenu(language)],
      ephemeral: true,
    });
  }
}

export async function handleTicketSelectMenu(
  interaction:
    | StringSelectMenuInteraction
    | UserSelectMenuInteraction,
) {
  if (!interaction.guild) return;

  const guild = interaction.guild;

  if (
    interaction.customId === TICKET_TYPE_MENU &&
    interaction.isStringSelectMenu()
  ) {
    const selectedValue = interaction.values[0];

    const key = pendingKey(guild.id, interaction.user.id);

    if (
      selectedValue === "language_ar" ||
      selectedValue === "language_en"
    ) {
      const selectedType = pendingTicketTypes.get(key);

      if (!selectedType) {
        const language = await getGuildLanguageOrDefault(guild.id);

        await interaction.update({
          content: getMessages(language).unknownType,
          components: [],
        });
        return;
      }

      const ticketLanguage: GuildLanguage =
        selectedValue === "language_ar" ? "ar" : "en";

      pendingTicketTypes.delete(key);

      try {
        const member = await guild.members.fetch(interaction.user.id);

        const ticketChannel = await createTicket(
          guild,
          member,
          selectedType,
          ticketLanguage,
        );

        const messages = getMessages(ticketLanguage);

        const isExisting =
          ticketChannel.type === 0 &&
          ticketChannel.topic?.includes(`ticket-owner:${member.id}`);

        await interaction.update({
          content: isExisting
            ? messages.duplicate(ticketChannel.toString())
            : messages.created(ticketChannel.toString()),
          components: [],
        });
      } catch (error) {
        console.error("Could not create ticket:", error);

        await interaction.update({
          content: getMessages(ticketLanguage).createError,
          components: [],
        });
      }

      return;
    }

    const validTypes = [
      "complaint",
      "staff_application",
      "suggestion",
      "girls_verification",
      "inquiry",
    ];

    if (!validTypes.includes(selectedValue)) {
      const language = await getGuildLanguageOrDefault(guild.id);

      await interaction.update({
        content: getMessages(language).unknownType,
        components: [],
      });
      return;
    }

    pendingTicketTypes.set(key, selectedValue);

    const guildLanguage = await getGuildLanguageOrDefault(guild.id);

    await interaction.update({
      content: getMessages(guildLanguage).chooseLanguage,
      components: [createTicketLanguageMenu(guildLanguage)],
    });

    return;
  }

  if (
    interaction.customId === TICKET_ADD_MEMBER_MENU &&
    interaction.isUserSelectMenu()
  ) {
    const member = interaction.member as GuildMember;

    if (!hasTicketPermission(member)) {
      const language = await getGuildLanguageOrDefault(guild.id);

      await interaction.update({
        content: getMessages(language).permission,
        components: [],
      });
      return;
    }

    const channel = interaction.channel;

    if (!channel || !channel.isTextBased()) {
      const language = await getGuildLanguageOrDefault(guild.id);

      await interaction.update({
        content: getMessages(language).notFound,
        components: [],
      });
      return;
    }

    const language = await getChannelTicketLanguage(
      channel.id,
      "topic" in channel ? channel.topic : null,
      guild.id,
    );

    const messages = getMessages(language);
    const userId = interaction.values[0];

    try {
      const target = await guild.members.fetch(userId);

      await channel.permissionOverwrites.create(target.id, {
        ViewChannel: true,
        SendMessages: true,
        ReadMessageHistory: true,
        AttachFiles: true,
        EmbedLinks: true,
      });

      await interaction.update({
        content: messages.added(target.toString()),
        components: [],
      });

      await channel.send(
        messages.addedNotice(
          target.toString(),
          interaction.user.toString(),
        ),
      );

      await sendTicketLog(
        guild,
        language === "ar"
          ? "تم إضافة عضو للتذكرة"
          : "Member Added to Ticket",
        `${channel}`,
        target.toString(),
        interaction.user.toString(),
      );
    } catch (error) {
      console.error("Could not add member to ticket:", error);

      await interaction.update({
        content: messages.addError,
        components: [],
      });
    }
  }
}
