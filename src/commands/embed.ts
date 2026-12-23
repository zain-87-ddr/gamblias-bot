
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  EmbedBuilder,
  MessageFlags,
  ModalBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  TextDisplayBuilder,
  TextInputBuilder,
  TextInputStyle,
  PermissionFlagsBits,
  SlashCommandBuilder,
  type ButtonInteraction,
  type ChatInputCommandInteraction,
  type ModalSubmitInteraction,
  type StringSelectMenuInteraction,
} from "discord.js";

import type { BotCommand } from "../types/command.js";

import {
  getEmbedStyle,
  saveEmbedStyle,
  DEFAULT_EMBED_SEPARATORS,
  type EmbedStyle,
  type EmbedTemplate,
  type EmbedSeparatorPosition,
} from "../embeds/store.ts";

import { EMBED_TEMPLATES } from "../embeds/catalog.ts";
import {
  embedEditorText,
  type EmbedEditorTextKey,
} from "../embeds/editor-language.ts";

import {
  getGuildLanguageOrDefault,
  type GuildLanguage,
} from "../settings/guild-settings.ts";

import { renderEmbedContainer } from "../embeds/render.ts";

const SEPARATOR_POSITIONS: EmbedSeparatorPosition[] = [
  "top",
  "after-author",
  "after-title",
  "after-description",
  "after-fields",
  "between-fields",
  "before-footer",
  "bottom",
];

type Draft = {
  userId: string;
  guildId: string;
  template: EmbedTemplate;
  style: EmbedStyle;
  language: GuildLanguage;
};

type EditorInteraction =
  | ButtonInteraction
  | StringSelectMenuInteraction
  | ModalSubmitInteraction;

const drafts = new Map<string, Draft>();

function tr(
  draft: Draft,
  key: EmbedEditorTextKey,
  values: Record<string, string> = {},
): string {
  return embedEditorText(draft.language, key, values);
}

function validUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function buildPreview(style: EmbedStyle, draft: Draft): ContainerBuilder {
  const embed = new EmbedBuilder();

  if (style.title !== undefined) {
    embed.setTitle(style.title || null);
  }

  if (style.description !== undefined) {
    embed.setDescription(style.description || null);
  }

  if (style.author !== undefined) {
    embed.setAuthor(
      style.author.name
        ? {
            name: style.author.name,
            ...(style.author.url ? { url: style.author.url } : {}),
            ...(style.author.iconURL ? { iconURL: style.author.iconURL } : {}),
          }
        : null,
    );
  }

  if (style.footer !== undefined) {
    embed.setFooter(
      style.footer.text
        ? {
            text: style.footer.text,
            ...(style.footer.iconURL ? { iconURL: style.footer.iconURL } : {}),
          }
        : null,
    );
  }

  if (style.image !== undefined) {
    embed.setImage(style.image || null);
  }

  if (style.thumbnail !== undefined) {
    embed.setThumbnail(style.thumbnail || null);
  }

  if (style.color !== undefined) {
    embed.setColor(style.color);
  }

  if (style.fields !== undefined) {
    embed.setFields(...style.fields);
  }

  if (style.timestamp === true) {
    embed.setTimestamp();
  }

  const hasContent =
    Boolean(embed.data.title) ||
    Boolean(embed.data.description) ||
    Boolean(embed.data.fields?.length) ||
    Boolean(embed.data.author) ||
    Boolean(embed.data.footer) ||
    Boolean(embed.data.image) ||
    Boolean(embed.data.thumbnail);

  if (!hasContent) {
    embed.setDescription(tr(draft, "preview"));
  }

  return renderEmbedContainer(embed, style.separators);
}

function buildEditor(draftId: string, draft: Draft) {
  const templateMenu = new StringSelectMenuBuilder()
    .setCustomId(`embed_template:${draftId}`)
    .setPlaceholder(tr(draft, "chooseTemplate"))
    .addOptions(
      EMBED_TEMPLATES.map((item) => ({
        label: draft.language === "ar" ? item.ar : item.en,
        value: item.value,
        default: item.value === draft.template,
      })),
    );

  const row1 = new ActionRowBuilder<StringSelectMenuBuilder>()
    .addComponents(templateMenu);

  const button = (
    action: string,
    label: string,
    style = ButtonStyle.Secondary,
  ) =>
    new ButtonBuilder()
      .setCustomId(`embed_edit:${action}:${draftId}`)
      .setLabel(label)
      .setStyle(style);

  const row2 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    button("title", tr(draft, "titleButton")),
    button("description", tr(draft, "descriptionButton")),
  );

  const row3 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    button("author", tr(draft, "authorButton")),
    button("footer", tr(draft, "footerButton")),
    button("separators", tr(draft, "separatorsButton")),
  );

  const row4 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    button("image", tr(draft, "imageButton")),
    button("thumbnail", tr(draft, "thumbnailButton")),
    button("color", tr(draft, "colorButton")),
    new ButtonBuilder()
      .setCustomId(`embed_timestamp:${draftId}`)
      .setLabel(tr(draft, "timestampButton"))
      .setStyle(
        draft.style.timestamp
          ? ButtonStyle.Success
          : ButtonStyle.Secondary,
      ),
  );

  const row5 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    button("field", tr(draft, "addField")),
    button("inline", tr(draft, "addInline")),
    new ButtonBuilder()
      .setCustomId(`embed_clear_fields:${draftId}`)
      .setLabel(tr(draft, "clearFields"))
      .setStyle(ButtonStyle.Danger),
    new ButtonBuilder()
      .setCustomId(`embed_save:${draftId}`)
      .setLabel(tr(draft, "save"))
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId(`embed_cancel:${draftId}`)
      .setLabel(tr(draft, "cancel"))
      .setStyle(ButtonStyle.Secondary),
  );

  const template = EMBED_TEMPLATES.find(
    (item) => item.value === draft.template,
  );

  const templateName = template
    ? draft.language === "ar" ? template.ar : template.en
    : draft.template;

  const placeholders = template?.placeholders.join(" • ") ?? "";

  const intro = new ContainerBuilder()
    .setAccentColor(0x5865f2)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `## ${tr(draft, "title")}\n` +
        `${tr(draft, "editing")}: **${templateName}**`,
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder()
        .setDivider(true)
        .setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `**${tr(draft, "variables")}:**\n` +
        `\`${placeholders || tr(draft, "noVariables")}\`\n\n` +
        tr(draft, "variableHelp"),
      ),
    );

  return {
    components: [
      intro,
      buildPreview(draft.style, draft),
      row1,
      row2,
      row3,
      row4,
      row5,
    ],
  };
}

function createInput(
  id: string,
  label: string,
  value?: string,
  style: TextInputStyle = TextInputStyle.Short,
  required = false,
  maxLength = 4000,
) {
  const input = new TextInputBuilder()
    .setCustomId(id)
    .setLabel(label)
    .setStyle(style)
    .setRequired(required)
    .setMaxLength(maxLength);

  if (value !== undefined && value.length > 0) {
    input.setValue(value);
  }

  return input;
}

function createModal(
  draftId: string,
  action: string,
  title: string,
  inputs: TextInputBuilder[],
) {
  const modal = new ModalBuilder()
    .setCustomId(`embed_modal:${action}:${draftId}`)
    .setTitle(title);

  for (const input of inputs) {
    modal.addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(input),
    );
  }

  return modal;
}

function createStatusContainer(
  title: string,
  description: string,
  color: number,
): ContainerBuilder {
  return new ContainerBuilder()
    .setAccentColor(color)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`## ${title}\n${description}`),
    );
}

function getDraftId(customId: string): string | undefined {
  const parts = customId.split(":");
  const prefix = parts[0];

  if (
    prefix === "embed_template" ||
    prefix === "embed_clear_fields" ||
    prefix === "embed_save" ||
    prefix === "embed_cancel" ||
    prefix === "embed_timestamp"
  ) {
    return parts[1];
  }

  if (prefix === "embed_edit" || prefix === "embed_modal") {
    return parts[2];
  }

  return undefined;
}

export const embedCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("embed")
    .setDescription("Open the Gamblias embed editor.")
    .setDefaultMemberPermissions(
      PermissionFlagsBits.ManageGuild.toString(),
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    if (!interaction.guild) {
      await interaction.reply({
        content: "This command can only be used inside a server.",
        ephemeral: true,
      });
      return;
    }

    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
      await interaction.reply({
        content: "You need Manage Server permission to use this command.",
        ephemeral: true,
      });
      return;
    }

    const language = await getGuildLanguageOrDefault(interaction.guild.id);
    const draftId = interaction.id.slice(-12);
    const template: EmbedTemplate = "warning";

    const draft: Draft = {
      userId: interaction.user.id,
      guildId: interaction.guild.id,
      template,
      language,
      style: structuredClone(
        getEmbedStyle(interaction.guild.id, template) ?? {},
      ),
    };

    drafts.set(draftId, draft);

    await interaction.reply({
      ...buildEditor(draftId, draft),
      flags: MessageFlags.Ephemeral | MessageFlags.IsComponentsV2,
    });
  },
};

export async function handleEmbedInteraction(
  interaction: EditorInteraction,
): Promise<boolean> {
  if (!interaction.customId.startsWith("embed_")) {
    return false;
  }

  const parts = interaction.customId.split(":");
  const prefix = parts[0];
  const draftId = getDraftId(interaction.customId);

  if (!draftId) {
    return false;
  }

  const draft = drafts.get(draftId);

  if (!draft) {
    await interaction.reply({
      content: "This editor has expired. Run /embed again.",
      ephemeral: true,
    });
    return true;
  }

  if (draft.userId !== interaction.user.id) {
    await interaction.reply({
      content: tr(draft, "ownerOnly"),
      ephemeral: true,
    });
    return true;
  }

  if (interaction.isStringSelectMenu()) {
    if (prefix !== "embed_template") {
      return false;
    }

    const template = interaction.values[0] as EmbedTemplate;

    if (!EMBED_TEMPLATES.some((item) => item.value === template)) {
      await interaction.reply({
        content: tr(draft, "unknownTemplate"),
        ephemeral: true,
      });
      return true;
    }

    draft.template = template;
    draft.style = structuredClone(
      getEmbedStyle(draft.guildId, template) ?? {},
    );

    await interaction.update(buildEditor(draftId, draft));
    return true;
  }

  if (interaction.isButton()) {
    if (prefix === "embed_timestamp") {
      draft.style.timestamp = !draft.style.timestamp;
      await interaction.update(buildEditor(draftId, draft));
      return true;
    }

    if (prefix === "embed_clear_fields") {
      draft.style.fields = [];
      await interaction.update(buildEditor(draftId, draft));
      return true;
    }

    if (prefix === "embed_save") {
      saveEmbedStyle(draft.guildId, draft.template, draft.style);
      drafts.delete(draftId);

      const template = EMBED_TEMPLATES.find(
        (item) => item.value === draft.template,
      );
      const templateName = template
        ? draft.language === "ar" ? template.ar : template.en
        : draft.template;

      await interaction.update({
        components: [
          createStatusContainer(
            tr(draft, "saved"),
            tr(draft, "savedDescription", { template: templateName }),
            0x57f287,
          ),
        ],
      });
      return true;
    }

    if (prefix === "embed_cancel") {
      drafts.delete(draftId);
      await interaction.update({
        components: [
          createStatusContainer(
            tr(draft, "closed"),
            tr(draft, "closedDescription"),
            0xed4245,
          ),
        ],
      });
      return true;
    }

    if (prefix !== "embed_edit") {
      return false;
    }

    const action = parts[1];
    let modal: ModalBuilder | null = null;

    switch (action) {
      case "title":
        modal = createModal(draftId, "title", tr(draft, "editTitle"), [
          createInput("value", tr(draft, "titleLabel"), draft.style.title, TextInputStyle.Short, false, 256),
        ]);
        break;

      case "description":
        modal = createModal(draftId, "description", tr(draft, "editDescription"), [
          createInput("value", tr(draft, "descriptionLabel"), draft.style.description, TextInputStyle.Paragraph, false, 4000),
        ]);
        break;

      case "author":
        modal = createModal(draftId, "author", tr(draft, "editAuthor"), [
          createInput("name", tr(draft, "authorName"), draft.style.author?.name, TextInputStyle.Short, false, 256),
          createInput("url", tr(draft, "authorUrl"), draft.style.author?.url, TextInputStyle.Short, false, 500),
          createInput("icon", tr(draft, "authorIcon"), draft.style.author?.iconURL, TextInputStyle.Short, false, 500),
        ]);
        break;

      case "footer":
        modal = createModal(draftId, "footer", tr(draft, "editFooter"), [
          createInput("text", tr(draft, "footerText"), draft.style.footer?.text, TextInputStyle.Short, false, 2048),
          createInput("icon", tr(draft, "footerIcon"), draft.style.footer?.iconURL, TextInputStyle.Short, false, 500),
        ]);
        break;

      case "separators":
        modal = createModal(draftId, "separators", tr(draft, "editSeparators"), [
          createInput(
            "positions",
            tr(draft, "separatorPositions"),
            (draft.style.separators ?? DEFAULT_EMBED_SEPARATORS).join(", "),
            TextInputStyle.Short,
            false,
            300,
          ),
        ]);
        break;

      case "image":
      case "thumbnail":
        modal = createModal(
          draftId,
          action,
          action === "image" ? tr(draft, "editImage") : tr(draft, "editThumbnail"),
          [
            createInput(
              "url",
              action === "image" ? tr(draft, "imageUrl") : tr(draft, "thumbnailUrl"),
              action === "image" ? draft.style.image : draft.style.thumbnail,
              TextInputStyle.Short,
              false,
              500,
            ),
          ],
        );
        break;

      case "color":
        modal = createModal(draftId, "color", tr(draft, "editColor"), [
          createInput(
            "value",
            tr(draft, "colorValue"),
            draft.style.color === undefined
              ? ""
              : `#${draft.style.color.toString(16).padStart(6, "0")}`,
            TextInputStyle.Short,
            false,
            7,
          ),
        ]);
        break;

      case "field":
      case "inline":
        modal = createModal(
          draftId,
          action,
          action === "inline" ? tr(draft, "addInlineTitle") : tr(draft, "addFieldTitle"),
          [
            createInput("name", tr(draft, "fieldName"), undefined, TextInputStyle.Short, true, 256),
            createInput("value", tr(draft, "fieldValue"), undefined, TextInputStyle.Paragraph, true, 1024),
          ],
        );
        break;

      default:
        return false;
    }

    await interaction.showModal(modal);
    return true;
  }

  if (interaction.isModalSubmit()) {
    if (prefix !== "embed_modal") {
      return false;
    }

    const action = parts[1];
    const get = (id: string) =>
      interaction.fields.getTextInputValue(id).trim();

    switch (action) {
      case "title":
        draft.style.title = get("value");
        break;

      case "description":
        draft.style.description = get("value");
        break;

      case "author": {
        const name = get("name");
        const url = get("url");
        const iconURL = get("icon");

        if ((url && !validUrl(url)) || (iconURL && !validUrl(iconURL))) {
          await interaction.reply({
            content: tr(draft, "invalidAuthorUrl"),
            ephemeral: true,
          });
          return true;
        }

        if (!name) {
          delete draft.style.author;
        } else {
          draft.style.author = {
            name,
            ...(url ? { url } : {}),
            ...(iconURL ? { iconURL } : {}),
          };
        }
        break;
      }

      case "footer": {
        const text = get("text");
        const iconURL = get("icon");

        if (iconURL && !validUrl(iconURL)) {
          await interaction.reply({
            content: tr(draft, "invalidFooterUrl"),
            ephemeral: true,
          });
          return true;
        }

        if (!text) {
          delete draft.style.footer;
        } else {
          draft.style.footer = {
            text,
            ...(iconURL ? { iconURL } : {}),
          };
        }
        break;
      }

      case "separators": {
        const raw = get("positions");

        if (!raw) {
          draft.style.separators = [];
          break;
        }

        const positions = [
          ...new Set(raw.split(",").map((item) => item.trim()).filter(Boolean)),
        ];

        const invalid = positions.filter(
          (item) => !SEPARATOR_POSITIONS.includes(item as EmbedSeparatorPosition),
        );

        if (invalid.length > 0) {
          await interaction.reply({
            content: tr(draft, "invalidSeparators", {
              positions: invalid.join(", "),
              allowed: SEPARATOR_POSITIONS.join(", "),
            }),
            ephemeral: true,
          });
          return true;
        }

        draft.style.separators = positions as EmbedSeparatorPosition[];
        break;
      }

      case "image":
      case "thumbnail": {
        const url = get("url");

        if (url && !validUrl(url)) {
          await interaction.reply({
            content: tr(draft, "invalidImageUrl"),
            ephemeral: true,
          });
          return true;
        }

        if (action === "image") {
          draft.style.image = url;
        } else {
          draft.style.thumbnail = url;
        }
        break;
      }

      case "color": {
        const value = get("value");

        if (!value) {
          delete draft.style.color;
          break;
        }

        const normalized = value.replace(/^#/, "");

        if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
          await interaction.reply({
            content: tr(draft, "invalidColor"),
            ephemeral: true,
          });
          return true;
        }

        draft.style.color = Number.parseInt(normalized, 16);
        break;
      }

      case "field":
      case "inline": {
        const name = get("name");
        const value = get("value");

        draft.style.fields ??= [];

        if (draft.style.fields.length >= 25) {
          await interaction.reply({
            content: tr(draft, "maxFields"),
            ephemeral: true,
          });
          return true;
        }

        draft.style.fields.push({
          name,
          value,
          inline: action === "inline",
        });
        break;
      }

      default:
        return false;
    }

    await interaction.update(buildEditor(draftId, draft));
    return true;
  }

  return false;
}
