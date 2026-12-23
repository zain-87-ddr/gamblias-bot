
import {
  ChannelType,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from "discord.js";

import type { BotCommand } from "../types/command.js";

import {
  sendConfiguredTicketPanel,
} from "../tickets/ticket-panel-flow.ts";

import {
  getGuildLanguageOrDefault,
} from "../settings/guild-settings.ts";

import {
  setTicketGuildConfig,
} from "../tickets/ticket-store.ts";

export const setupTicketsCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("setup-tickets")
    .setDescription("Configure and send the ticket system panel.")
    .addRoleOption((option) =>
      option
        .setName("manager_role")
        .setDescription("Role responsible for managing tickets.")
        .setRequired(true),
    )
    .addChannelOption((option) =>
      option
        .setName("category")
        .setDescription("Category where new tickets will be created.")
        .addChannelTypes(ChannelType.GuildCategory)
        .setRequired(false),
    )
    .addChannelOption((option) =>
      option
        .setName("log_channel")
        .setDescription("Channel where ticket logs will be sent.")
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(false),
    )
    .setDefaultMemberPermissions(
      PermissionFlagsBits.Administrator,
    ),

  async execute(interaction) {
    const guild = interaction.guild;

    if (!guild) {
      await interaction.reply({
        content: "This command must be used inside a server.",
        ephemeral: true,
      });
      return;
    }

    const language = await getGuildLanguageOrDefault(guild.id);
    const managerRole = interaction.options.getRole("manager_role");
    const category = interaction.options.getChannel("category");
    const logChannel = interaction.options.getChannel("log_channel");

    if (!managerRole || managerRole.guild.id !== guild.id) {
      await interaction.reply({
        content: language === "ar"
          ? "اختار رتبة صحيحة من نفس السيرفر."
          : "Select a valid role from this server.",
        ephemeral: true,
      });
      return;
    }

    if (category && category.type !== ChannelType.GuildCategory) {
      await interaction.reply({
        content: language === "ar"
          ? "اختار تصنيف صحيح."
          : "Select a valid category.",
        ephemeral: true,
      });
      return;
    }

    if (logChannel && logChannel.type !== ChannelType.GuildText) {
      await interaction.reply({
        content: language === "ar"
          ? "اختار قناة نصية صحيحة للسجلات."
          : "Select a valid text channel for logs.",
        ephemeral: true,
      });
      return;
    }

    const channel = interaction.channel;

    if (
      !channel ||
      channel.type !== ChannelType.GuildText
    ) {
      await interaction.reply({
        content: language === "ar"
          ? "لا يمكن إرسال لوحة التذاكر في هذه القناة."
          : "The ticket panel cannot be sent in this channel.",
        ephemeral: true,
      });
      return;
    }

    await interaction.deferReply({
      ephemeral: true,
    });

    try {
      await setTicketGuildConfig(guild.id, {
        staffRoleId: managerRole.id,
        panelChannelId: channel.id,
        ...(category ? { categoryId: category.id } : {}),
        ...(logChannel ? { logChannelId: logChannel.id } : {}),
      });

      await sendConfiguredTicketPanel(channel);

      await interaction.editReply({
        content: language === "ar"
          ? [
              "تم إعداد نظام التذاكر وإرسال اللوحة.",
              "",
              `رتبة مسؤول التذاكر: ${managerRole}`,
              `تصنيف التذاكر: ${category ?? "بدون تغيير"}`,
              `قناة السجلات: ${logChannel ?? "بدون تغيير"}`,
            ].join("\n")
          : [
              "Ticket system configured and panel sent.",
              "",
              `Ticket Manager Role: ${managerRole}`,
              `Ticket Category: ${category ?? "Unchanged"}`,
              `Ticket Log Channel: ${logChannel ?? "Unchanged"}`,
            ].join("\n"),
      });
    } catch (error) {
      console.error(
        `[Tickets] Could not setup ticket system for ${guild.id}:`,
        error,
      );

      await interaction.editReply({
        content: language === "ar"
          ? "حصل خطأ أثناء إعداد نظام التذاكر."
          : "An error occurred while setting up the ticket system.",
      });
    }
  },
};
