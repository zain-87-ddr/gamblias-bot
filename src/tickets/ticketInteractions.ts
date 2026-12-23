
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  UserSelectMenuBuilder,
  type ButtonInteraction,
  type GuildMember,
  type StringSelectMenuInteraction,
  type TextChannel,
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
  createTicketManagementMenu,
  createTicketDeleteConfirmation,
  createTicket,
  getChannelTicketLanguage,
  isValidTicketType,
} from "./ticket.ts";

import {
  getTicketRecord,
  getTicketGuildConfig,
  findOpenTicketByOwner,
  updateTicketRecord,
  deleteTicketRecord,
} from "./ticket-store.ts";

import { createTicketTranscript } from "./ticket-transcript.ts";

import type { GuildLanguage } from "../settings/guild-settings.ts";

export const TICKET_REMOVE_MEMBER_MENU =
  "ticket_remove_member_menu";

const pendingTicketTypes = new Map<string, string>();

function pendingKey(guildId: string, userId: string) {
  return `${guildId}:${userId}`;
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
      manageMembers: "👥 اختار العملية المطلوبة لإدارة أعضاء التذكرة.",
      addMember: "👤 اختار العضو اللي عايز تضيفه للتذكرة.",
      removeMember: "👤 اختار العضو اللي عايز تشيله من التذكرة.",
      confirmClose: "🔒 هل أنت متأكد من إغلاق التذكرة؟",
      confirm: "تأكيد الإغلاق",
      cancel: "إلغاء",
      cancelled: "❌ تم إلغاء العملية.",
      closing: "🔒 جاري إغلاق التذكرة وحفظ المحادثة...",
      closed: "🔒 **التذكرة مغلقة.**",
      reopened: "🔓 **تم إعادة فتح التذكرة.**",
      reopenError: "❌ حصل خطأ أثناء إعادة فتح التذكرة.",
      deleteConfirm: "🗑️ هل أنت متأكد إنك عايز تحذف التذكرة نهائيًا؟",
      deleted: "🗑️ جاري حذف التذكرة...",
      deleteError: "❌ حصل خطأ أثناء حذف التذكرة.",
      closedTicket: "❌ التذكرة مغلقة. لازم تعيد فتحها الأول.",
      closedLog: "تم إغلاق تذكرة",
      reopenedLog: "تم إعادة فتح تذكرة",
      deletedLog: "تم حذف تذكرة",
      unknownType: "❌ نوع التذكرة غير معروف.",
      created: (channel: string) => `✅ تم إنشاء التذكرة: ${channel}`,
      duplicate: (channel: string) => `⚠️ عندك تذكرة مفتوحة بالفعل: ${channel}`,
      createError: "❌ حصل خطأ أثناء إنشاء التذكرة.",
      notFound: "❌ مش قادر أوصل للتذكرة.",
      added: (user: string) => `✅ تم إضافة ${user} للتذكرة.`,
      removed: (user: string) => `✅ تم إزالة ${user} من التذكرة.`,
      addedNotice: (user: string, moderator: string) =>
        `➕ تم إضافة ${user} للتذكرة بواسطة ${moderator}.`,
      removedNotice: (user: string, moderator: string) =>
        `➖ تم إزالة ${user} من التذكرة بواسطة ${moderator}.`,
      addError: "❌ حصل خطأ أثناء إضافة العضو.",
      removeError: "❌ حصل خطأ أثناء إزالة العضو.",
      cannotRemoveOwner: "❌ مينفعش تشيل صاحب التذكرة من تذكرته.",
      ownerOnlyClose: "❌ صاحب التذكرة أو فريق الإدارة فقط يقدر يقفل التذكرة.",
      notTicket: "❌ القناة دي مش تذكرة مسجلة.",
      closeFailed: "❌ حصل خطأ أثناء إغلاق التذكرة.",
      transcriptSaved: "📄 تم حفظ نسخة المحادثة في قناة اللوج أو داخل التذكرة.",
      transcriptFailed: "⚠️ تعذر إنشاء نسخة المحادثة.",
    };
  }

  return {
    chooseType: "🎫 Choose a ticket type from the menu below.",
    chooseLanguage: "🌐 Choose the language you want to use inside this ticket.",
    permission: "❌ You don't have permission to manage tickets.",
    claimed: (user: string) => `🙋 **This ticket was claimed by ${user}.**`,
    unclaimed: "↩️ **Ticket claim has been removed.**",
    alreadyClaimed: (user: string) => `⚠️ This ticket is already claimed by ${user}.`,
    manageMembers: "👥 Choose the member management action.",
    addMember: "👤 Choose the member you want to add to this ticket.",
    removeMember: "👤 Choose the member you want to remove from this ticket.",
    confirmClose: "🔒 Are you sure you want to close this ticket?",
    confirm: "Confirm Close",
    cancel: "Cancel",
    cancelled: "❌ The operation was cancelled.",
    closing: "🔒 Closing ticket and saving the transcript...",
    closed: "🔒 **This ticket is closed.**",
    reopened: "🔓 **Ticket reopened.**",
    reopenError: "❌ An error occurred while reopening the ticket.",
    deleteConfirm: "🗑️ Are you sure you want to permanently delete this ticket?",
    deleted: "🗑️ Deleting ticket...",
    deleteError: "❌ An error occurred while deleting the ticket.",
    closedTicket: "❌ This ticket is closed. Reopen it first.",
    closedLog: "Ticket Closed",
    reopenedLog: "Ticket Reopened",
    deletedLog: "Ticket Deleted",
    unknownType: "❌ Unknown ticket type.",
    created: (channel: string) => `✅ Ticket created: ${channel}`,
    duplicate: (channel: string) => `⚠️ You already have an open ticket: ${channel}`,
    createError: "❌ An error occurred while creating the ticket.",
    notFound: "❌ I couldn't find this ticket.",
    added: (user: string) => `✅ Added ${user} to the ticket.`,
    removed: (user: string) => `✅ Removed ${user} from the ticket.`,
    addedNotice: (user: string, moderator: string) =>
      `➕ ${user} was added to the ticket by ${moderator}.`,
    removedNotice: (user: string, moderator: string) =>
      `➖ ${user} was removed from the ticket by ${moderator}.`,
    addError: "❌ An error occurred while adding the member.",
    removeError: "❌ An error occurred while removing the member.",
    cannotRemoveOwner: "❌ You cannot remove the ticket owner.",
    ownerOnlyClose: "❌ Only the ticket owner or staff can close this ticket.",
    notTicket: "❌ This channel is not a registered ticket.",
    closeFailed: "❌ An error occurred while closing the ticket.",
    transcriptSaved: "📄 The transcript was saved to the log channel or inside the ticket.",
    transcriptFailed: "⚠️ The transcript could not be generated.",
  };
}

async function hasTicketPermission(member: GuildMember) {
  const config = await getTicketGuildConfig(member.guild.id);

  const hasManagerRole =
    Boolean(config.staffRoleId) &&
    member.roles.cache.has(config.staffRoleId!);

  return (
    hasBotPermission(
      member.guild.id,
      member,
      "management.tickets",
    ) || hasManagerRole
  );
}

async function getTicketTextChannel(
  interaction:
    | ButtonInteraction
    | StringSelectMenuInteraction
    | UserSelectMenuInteraction,
): Promise<TextChannel | null> {
  const channel = interaction.channel;

  if (!channel || channel.type !== ChannelType.GuildText) {
    return null;
  }

  return channel as TextChannel;
}

async function writeTicketLog(
  guild: ButtonInteraction["guild"] & {},
  action: string,
  channel: TextChannel,
  ownerId?: string,
  moderator?: string,
  details?: string,
) {
  try {
    await sendTicketLog(
      guild,
      action,
      `${channel} (\`${channel.id}\`)`,
      ownerId ? `<@${ownerId}>` : undefined,
      moderator,
      details,
    );
  } catch (error) {
    console.error("Ticket log error:", error);
  }
}

function createRemoveMemberMenu(language: GuildLanguage) {
  const menu = new UserSelectMenuBuilder()
    .setCustomId(TICKET_REMOVE_MEMBER_MENU)
    .setPlaceholder(
      language === "ar"
        ? "👤 اختار العضو المراد إزالته"
        : "👤 Choose a member to remove",
    )
    .setMinValues(1)
    .setMaxValues(1);

  return new ActionRowBuilder<UserSelectMenuBuilder>()
    .addComponents(menu);
}

async function saveTranscript(
  channel: TextChannel,
  language: GuildLanguage,
  actor: string,
) {
  const config = await getTicketGuildConfig(channel.guild.id);
  const transcript = await createTicketTranscript(channel);

  if (config.logChannelId) {
    const logChannel = await channel.guild.channels.fetch(
      config.logChannelId,
    ).catch(() => null);

    if (logChannel?.type === ChannelType.GuildText) {
      await logChannel.send({
        content: language === "ar"
          ? `📄 نسخة محادثة ${channel} بعد إغلاقها بواسطة ${actor}.`
          : `📄 Transcript for ${channel}, closed by ${actor}.`,
        files: [transcript],
      });

      return;
    }
  }

  await channel.send({
    content: language === "ar"
      ? `📄 نسخة المحادثة قبل الإغلاق — بواسطة ${actor}.`
      : `📄 Ticket transcript before closing — by ${actor}.`,
    files: [transcript],
  });
}

async function closeTicket(
  interaction: ButtonInteraction,
  channel: TextChannel,
  language: GuildLanguage,
  ownerId: string,
) {
  const messages = getMessages(language);

  await interaction.deferUpdate();

  let transcriptSaved = false;

  try {
    try {
      await saveTranscript(
        channel,
        language,
        interaction.user.toString(),
      );
      transcriptSaved = true;
    } catch (error) {
      console.error("Could not save ticket transcript:", error);
    }

    await channel.permissionOverwrites.edit(ownerId, {
      SendMessages: false,
    });

    await updateTicketRecord(channel.id, {
      status: "closed",
      claimedBy: undefined,
    });

    await channel.send({
      content: messages.closed,
      components: [createTicketManagementMenu(language, true)],
    });

    await writeTicketLog(
      channel.guild,
      messages.closedLog,
      channel,
      ownerId,
      interaction.user.toString(),
      transcriptSaved
        ? "Transcript saved."
        : "Transcript could not be saved.",
    );

    await interaction.followUp({
      content: transcriptSaved
        ? messages.transcriptSaved
        : messages.transcriptFailed,
      ephemeral: true,
    });
  } catch (error) {
    console.error("Could not close ticket:", error);

    await interaction.followUp({
      content: messages.closeFailed,
      ephemeral: true,
    }).catch(() => null);
  }
}

export async function handleTicketButton(
  interaction: ButtonInteraction,
) {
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

  const channel = await getTicketTextChannel(interaction);

  if (!channel) {
    await interaction.reply({
      content: getMessages(guildLanguage).notFound,
      ephemeral: true,
    });
    return;
  }

  const language = await getChannelTicketLanguage(
    channel.id,
    channel.topic,
    guild.id,
  );

  const messages = getMessages(language);
  const member = await guild.members.fetch(interaction.user.id);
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
      member.id === ticket.ownerId ||
      await hasTicketPermission(member);

    if (!allowed) {
      await interaction.reply({
        content: messages.ownerOnlyClose,
        ephemeral: true,
      });
      return;
    }

    if (ticket.status === "closed") {
      await interaction.reply({
        content: messages.closedTicket,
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

    await closeTicket(
      interaction,
      channel,
      language,
      ticket.ownerId,
    );
    return;
  }

  if (!ticket) {
    await interaction.reply({
      content: messages.notTicket,
      ephemeral: true,
    });
    return;
  }

  if (!await hasTicketPermission(member)) {
    await interaction.reply({
      content: messages.permission,
      ephemeral: true,
    });
    return;
  }

  if (ticket.status === "closed") {
    await interaction.reply({
      content: messages.closedTicket,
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

    if (latestTicket.status === "closed") {
      await interaction.reply({
        content: messages.closedTicket,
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

      await writeTicketLog(
        guild,
        language === "ar" ? "تم إلغاء استلام التذكرة" : "Ticket Unclaimed",
        channel,
        ticket.ownerId,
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

    await writeTicketLog(
      guild,
      language === "ar" ? "تم استلام تذكرة" : "Ticket Claimed",
      channel,
      ticket.ownerId,
      interaction.user.toString(),
    );
    return;
  }

  if (interaction.customId === TICKET_ADD_MEMBER_BUTTON) {
    await interaction.reply({
      content: messages.manageMembers,
      components: [createTicketManagementMenu(language, false)],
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

    const managementActions = [
      "ticket_add",
      "ticket_remove",
      "ticket_reopen",
      "ticket_delete",
      "ticket_delete_confirm",
      "ticket_delete_cancel",
    ];

    if (managementActions.includes(selectedValue)) {
      const channel = await getTicketTextChannel(interaction);
      const ticket = channel
        ? await getTicketRecord(channel.id)
        : null;

      if (!channel || !ticket) {
        const language = await getGuildLanguageOrDefault(guild.id);

        await interaction.reply({
          content: getMessages(language).notTicket,
          ephemeral: true,
        });
        return;
      }

      const language = await getChannelTicketLanguage(
        channel.id,
        channel.topic,
        guild.id,
      );

      const messages = getMessages(language);
      const member = await guild.members.fetch(interaction.user.id);

      if (!await hasTicketPermission(member)) {
        await interaction.reply({
          content: messages.permission,
          ephemeral: true,
        });
        return;
      }

      if (selectedValue === "ticket_add") {
        if (ticket.status === "closed") {
          await interaction.reply({
            content: messages.closedTicket,
            ephemeral: true,
          });
          return;
        }

        await interaction.reply({
          content: messages.addMember,
          components: [createAddMemberMenu(language)],
          ephemeral: true,
        });
        return;
      }

      if (selectedValue === "ticket_remove") {
        if (ticket.status === "closed") {
          await interaction.reply({
            content: messages.closedTicket,
            ephemeral: true,
          });
          return;
        }

        await interaction.reply({
          content: messages.removeMember,
          components: [createRemoveMemberMenu(language)],
          ephemeral: true,
        });
        return;
      }

      if (selectedValue === "ticket_reopen") {
        if (ticket.status !== "closed") {
          await interaction.reply({
            content: messages.notTicket,
            ephemeral: true,
          });
          return;
        }

        try {
          await channel.permissionOverwrites.edit(ticket.ownerId, {
            ViewChannel: true,
            SendMessages: true,
            ReadMessageHistory: true,
            AttachFiles: true,
            EmbedLinks: true,
          });

          await updateTicketRecord(channel.id, {
            status: "open",
            claimedBy: undefined,
          });

          await interaction.update({
            content: messages.reopened,
            components: [],
          });

          await channel.send({
            content: messages.reopened,
            components: [createTicketManagementMenu(language, false)],
          });

          await writeTicketLog(
            guild,
            messages.reopenedLog,
            channel,
            ticket.ownerId,
            interaction.user.toString(),
          );
        } catch (error) {
          console.error("Could not reopen ticket:", error);

          const response = {
            content: messages.reopenError,
            ephemeral: true,
          };

          if (interaction.replied || interaction.deferred) {
            await interaction.followUp(response).catch(() => null);
          } else {
            await interaction.reply(response).catch(() => null);
          }
        }

        return;
      }

      if (selectedValue === "ticket_delete") {
        await interaction.reply({
          content: messages.deleteConfirm,
          components: [createTicketDeleteConfirmation(language)],
          ephemeral: true,
        });
        return;
      }

      if (selectedValue === "ticket_delete_cancel") {
        await interaction.update({
          content: messages.cancelled,
          components: [],
        });
        return;
      }

      if (selectedValue === "ticket_delete_confirm") {
        await interaction.update({
          content: messages.deleted,
          components: [],
        });

        try {
          await writeTicketLog(
            guild,
            messages.deletedLog,
            channel,
            ticket.ownerId,
            interaction.user.toString(),
          );

          await channel.delete("Ticket deleted by staff");
          await deleteTicketRecord(channel.id);
        } catch (error) {
          console.error("Could not delete ticket:", error);

          await interaction.followUp({
            content: messages.deleteError,
            ephemeral: true,
          }).catch(() => null);
        }

        return;
      }
    }

    if (
      selectedValue === "language_ar" ||
      selectedValue === "language_en"
    ) {
      const key = pendingKey(guild.id, interaction.user.id);
      const selectedType = pendingTicketTypes.get(key);

      if (!selectedType || !isValidTicketType(selectedType)) {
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
        const existing = await findOpenTicketByOwner(
          guild.id,
          member.id,
        );

        if (existing) {
          const existingChannel = await guild.channels.fetch(
            existing.channelId,
          ).catch(() => null);

          if (existingChannel) {
            await interaction.update({
              content: getMessages(ticketLanguage).duplicate(
                existingChannel.toString(),
              ),
              components: [],
            });
            return;
          }
        }

        const ticketChannel = await createTicket(
          guild,
          member,
          selectedType,
          ticketLanguage,
        );

        await interaction.update({
          content: getMessages(ticketLanguage).created(
            ticketChannel.toString(),
          ),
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

    if (!isValidTicketType(selectedValue)) {
      const language = await getGuildLanguageOrDefault(guild.id);

      await interaction.update({
        content: getMessages(language).unknownType,
        components: [],
      });
      return;
    }

    pendingTicketTypes.set(
      pendingKey(guild.id, interaction.user.id),
      selectedValue,
    );

    const guildLanguage = await getGuildLanguageOrDefault(guild.id);

    await interaction.update({
      content: getMessages(guildLanguage).chooseLanguage,
      components: [createTicketLanguageMenu(guildLanguage)],
    });
    return;
  }

  if (
    interaction.isUserSelectMenu() &&
    (
      interaction.customId === TICKET_ADD_MEMBER_MENU ||
      interaction.customId === TICKET_REMOVE_MEMBER_MENU
    )
  ) {
    const channel = await getTicketTextChannel(interaction);

    if (!channel) {
      const language = await getGuildLanguageOrDefault(guild.id);

      await interaction.update({
        content: getMessages(language).notFound,
        components: [],
      });
      return;
    }

    const language = await getChannelTicketLanguage(
      channel.id,
      channel.topic,
      guild.id,
    );

    const messages = getMessages(language);
    const member = await guild.members.fetch(interaction.user.id);

    if (!await hasTicketPermission(member)) {
      await interaction.update({
        content: messages.permission,
        components: [],
      });
      return;
    }

    const ticket = await getTicketRecord(channel.id);

    if (!ticket) {
      await interaction.update({
        content: messages.notTicket,
        components: [],
      });
      return;
    }

    if (ticket.status === "closed") {
      await interaction.update({
        content: messages.closedTicket,
        components: [],
      });
      return;
    }

    const userId = interaction.values[0];

    if (
      interaction.customId === TICKET_REMOVE_MEMBER_MENU &&
      userId === ticket.ownerId
    ) {
      await interaction.update({
        content: messages.cannotRemoveOwner,
        components: [],
      });
      return;
    }

    try {
      const target = await guild.members.fetch(userId);

      if (interaction.customId === TICKET_ADD_MEMBER_MENU) {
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

        await writeTicketLog(
          guild,
          language === "ar" ? "تم إضافة عضو للتذكرة" : "Member Added to Ticket",
          channel,
          ticket.ownerId,
          interaction.user.toString(),
          `Member: ${target.id}`,
        );
      } else {
        await channel.permissionOverwrites.delete(target.id);

        await interaction.update({
          content: messages.removed(target.toString()),
          components: [],
        });

        await channel.send(
          messages.removedNotice(
            target.toString(),
            interaction.user.toString(),
          ),
        );

        await writeTicketLog(
          guild,
          language === "ar" ? "تم إزالة عضو من التذكرة" : "Member Removed from Ticket",
          channel,
          ticket.ownerId,
          interaction.user.toString(),
          `Member: ${target.id}`,
        );
      }
    } catch (error) {
      console.error("Could not update ticket members:", error);

      await interaction.update({
        content: interaction.customId === TICKET_ADD_MEMBER_MENU
          ? messages.addError
          : messages.removeError,
        components: [],
      }).catch(() => null);
    }
  }
}
