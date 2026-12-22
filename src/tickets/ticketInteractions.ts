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
      permission: "❌ مش مسموح لك تستخدم Permission **Tickets**.",
      claimed: (user: string) => `🙋 **تم استلام التذكرة بواسطة ${user}.**`,
      addMember: "👤 اختار العضو اللي عايز تضيفه للتذكرة.",
      confirmClose: "🔒 هل أنت متأكد من قفل التذكرة؟",
      confirm: "تأكيد الإغلاق",
      cancel: "إلغاء",
      cancelled: "❌ تم إلغاء قفل التذكرة.",
      closing: "🔒 جاري قفل التذكرة...",
      closedLog: "تم قفل تذكرة",
      unknownType: "❌ نوع التذكرة غير معروف.",
      created: (channel: string) => `✅ تم إنشاء التذكرة: ${channel}`,
      duplicate: (channel: string) => `⚠️ عندك تذكرة مفتوحة بالفعل: ${channel}`,
      createError: "❌ حصل خطأ أثناء إنشاء التذكرة.",
      notFound: "❌ مش قادر أوصل للتذكرة.",
      added: (user: string) => `✅ تم إضافة ${user} للتذكرة.`,
      addedNotice: (user: string, moderator: string) =>
        `➕ تم إضافة ${user} للتذكرة بواسطة ${moderator}.`,
      addError: "❌ حصل خطأ أثناء إضافة العضو.",
    };
  }

  return {
    chooseType: "🎫 Choose a ticket type from the menu below.",
    chooseLanguage: "🌐 Choose the language you want to use in this ticket.",
    permission: "❌ You don't have the **Tickets** permission.",
    claimed: (user: string) => `🙋 **This ticket was claimed by ${user}.**`,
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
  };
}

export async function handleTicketButton(
  interaction: ButtonInteraction,
) {
  if (!interaction.guild) return;

  const guildLanguage = await getGuildLanguageOrDefault(
    interaction.guild.id,
  );

  if (interaction.customId === TICKET_PANEL_BUTTON) {
    await interaction.reply({
      content: getMessages(guildLanguage).chooseType,
      components: [createTicketTypeMenu(guildLanguage)],
      ephemeral: true,
    });

    return;
  }

  if (
    !hasTicketPermission(
      interaction.member as GuildMember,
    )
  ) {
    await interaction.reply({
      content: getMessages(guildLanguage).permission,
      ephemeral: true,
    });

    return;
  }

  const channel = interaction.channel;

  const language = channel
    ? await getChannelTicketLanguage(
        channel.id,
        "topic" in channel ? channel.topic : null,
        interaction.guild.id,
      )
    : guildLanguage;

  const messages = getMessages(language);

  if (interaction.customId === TICKET_CLAIM_BUTTON) {
    if (!channel || !channel.isTextBased()) return;

    await interaction.update({
      content: messages.claimed(interaction.user.toString()),
      components: [
        createTicketButtons(language),
      ],
    });

    await sendTicketLog(
      interaction.guild,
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

    return;
  }

  if (interaction.customId === TICKET_CLOSE_BUTTON) {
    if (!channel || !channel.isTextBased()) return;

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

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      confirmButton,
      cancelButton,
    );

    await interaction.reply({
      content: messages.confirmClose,
      components: [row],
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

  if (interaction.customId === "ticket_close_confirm") {
    if (!channel || !channel.isTextBased()) return;

    await sendTicketLog(
      interaction.guild,
      messages.closedLog,
      `#${channel.name} (\`${channel.id}\`)`,
      undefined,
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
        console.error("Could not delete ticket:", error);
      }
    }, 3000);
  }
}

export async function handleTicketSelectMenu(
  interaction:
    | StringSelectMenuInteraction
    | UserSelectMenuInteraction,
) {
  if (!interaction.guild) return;

  if (interaction.customId === TICKET_TYPE_MENU) {
    const selectedValue = interaction.values[0];

    const key = pendingKey(
      interaction.guild.id,
      interaction.user.id,
    );

    // مرحلة اختيار لغة التذكرة
    if (
      selectedValue === "language_ar" ||
      selectedValue === "language_en"
    ) {
      const selectedType = pendingTicketTypes.get(key);

      if (!selectedType) {
        const language = await getGuildLanguageOrDefault(
          interaction.guild.id,
        );

        await interaction.update({
          content: getMessages(language).unknownType,
          components: [],
        });

        return;
      }

      const ticketLanguage: GuildLanguage =
        selectedValue === "language_ar" ? "ar" : "en";

      pendingTicketTypes.delete(key);

      const member = await interaction.guild.members.fetch(
        interaction.user.id,
      );

      try {
        const ticket = await createTicket(
          interaction.guild,
          member,
          selectedType,
          ticketLanguage,
        );

        const languageMessages = getMessages(ticketLanguage);

        const isExisting =
          ticket.type === 0 &&
          ticket.topic?.includes(`ticket-owner:${member.id}`);

        await interaction.update({
          content: isExisting
            ? languageMessages.duplicate(ticket.toString())
            : languageMessages.created(ticket.toString()),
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

    // مرحلة اختيار نوع التذكرة
    const validTypes = [
      "complaint",
      "staff_application",
      "suggestion",
      "girls_verification",
      "inquiry",
    ];

    if (!validTypes.includes(selectedValue)) {
      const language = await getGuildLanguageOrDefault(
        interaction.guild.id,
      );

      await interaction.update({
        content: getMessages(language).unknownType,
        components: [],
      });

      return;
    }

    pendingTicketTypes.set(key, selectedValue);

    const guildLanguage = await getGuildLanguageOrDefault(
      interaction.guild.id,
    );

    await interaction.update({
      content: getMessages(guildLanguage).chooseLanguage,
      components: [
        createTicketLanguageMenu(guildLanguage),
      ],
    });

    return;
  }

  if (interaction.customId === TICKET_ADD_MEMBER_MENU) {
    const guildLanguage = await getGuildLanguageOrDefault(
      interaction.guild.id,
    );

    if (
      !hasTicketPermission(
        interaction.member as GuildMember,
      )
    ) {
      await interaction.update({
        content: getMessages(guildLanguage).permission,
        components: [],
      });

      return;
    }

    const channel = interaction.channel;

    if (!channel || !channel.isTextBased()) {
      await interaction.update({
        content: getMessages(guildLanguage).notFound,
        components: [],
      });

      return;
    }

    const language = await getChannelTicketLanguage(
      channel.id,
      "topic" in channel ? channel.topic : null,
      interaction.guild.id,
    );

    const messages = getMessages(language);
    const userId = interaction.values[0];

    try {
      await channel.permissionOverwrites.create(userId, {
        ViewChannel: true,
        SendMessages: true,
        ReadMessageHistory: true,
      });

      await interaction.update({
        content: messages.added(`<@${userId}>`),
        components: [],
      });

      await channel.send(
        messages.addedNotice(
          `<@${userId}>`,
          interaction.user.toString(),
        ),
      );

      await sendTicketLog(
        interaction.guild,
        language === "ar"
          ? "تم إضافة عضو للتذكرة"
          : "Member Added to Ticket",
        `${channel}`,
        `<@${userId}>`,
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
