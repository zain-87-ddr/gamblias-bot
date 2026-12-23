import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  EmbedBuilder,
  MessageFlags,
  ModalBuilder,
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

type EmojiTarget =
  | "title"
  | "description"
  | "author"
  | "footer"
  | "field-name"
  | "field-value";

type GuildEmojiOption = {
  id: string;
  name: string;
  animated: boolean;
};

type Draft = {
  userId: string;
  guildId: string;
  template: EmbedTemplate;
  style: EmbedStyle;
  language: GuildLanguage;
  selectedFieldIndex?: number;
  guildEmojis: GuildEmojiOption[];
  pendingEmojiTarget?: EmojiTarget;
  templatePage: number;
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

function appendText(
  current: string | undefined,
  addition: string,
): string {
  return current?.trim()
    ? `${current.trim()} ${addition}`
    : addition;
}

function insertEmoji(
  draft: Draft,
  emoji: GuildEmojiOption,
): boolean {
  const target = draft.pendingEmojiTarget;

  if (!target) return false;

  const emojiText = emoji.animated
    ? `<a:${emoji.name}:${emoji.id}>`
    : `<:${emoji.name}:${emoji.id}>`;

  switch (target) {
    case "title":
      draft.style.title = appendText(
        draft.style.title,
        emojiText,
      );
      break;

    case "description":
      draft.style.description = appendText(
        draft.style.description,
        emojiText,
      );
      break;

    case "author":
      draft.style.author ??= { name: "" };
      draft.style.author.name = appendText(
        draft.style.author.name,
        emojiText,
      );
      break;

    case "footer":
      draft.style.footer ??= { text: "" };
      draft.style.footer.text = appendText(
        draft.style.footer.text,
        emojiText,
      );
      break;

    case "field-name":
    case "field-value": {
      const field =
        draft.selectedFieldIndex === undefined
          ? undefined
          : draft.style.fields?.[draft.selectedFieldIndex];

      if (!field) return false;

      if (target === "field-name") {
        field.name = appendText(field.name, emojiText);
      } else {
        field.value = appendText(field.value, emojiText);
      }

      break;
    }
  }

  draft.pendingEmojiTarget = undefined;
  return true;
}

function buildPreview(
  style: EmbedStyle,
  draft: Draft,
): ContainerBuilder {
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
            ...(style.author.url
              ? { url: style.author.url }
              : {}),
            ...(style.author.iconURL
              ? { iconURL: style.author.iconURL }
              : {}),
          }
        : null,
    );
  }

  if (style.footer !== undefined) {
    embed.setFooter(
      style.footer.text
        ? {
            text: style.footer.text,
            ...(style.footer.iconURL
              ? { iconURL: style.footer.iconURL }
              : {}),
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

  const container = renderEmbedContainer(
    embed,
    style.separators,
  );

  const template = EMBED_TEMPLATES.find(
    (item) => item.value === draft.template,
  );

  const templateName = template
    ? draft.language === "ar"
      ? template.ar
      : template.en
    : draft.template;

  const placeholders =
    template?.placeholders.join(" • ") ?? "";

  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      `## ${tr(draft, "title")}\n` +
        `${tr(draft, "editing")}: **${templateName}**\n\n` +
        `**${tr(draft, "variables")}:**\n` +
        `\`${placeholders || tr(draft, "noVariables")}\`\n\n` +
        tr(draft, "variableHelp"),
    ),
  );

  return container;
}

function buildEmojiMenu(
  draftId: string,
  draft: Draft,
) {
  const menu = new StringSelectMenuBuilder()
    .setCustomId(`embed_emoji_select:${draftId}`)
    .setPlaceholder(tr(draft, "chooseGuildEmoji"));

  if (draft.guildEmojis.length === 0) {
    menu
      .setDisabled(true)
      .addOptions({
        label: tr(draft, "noGuildEmojis"),
        value: "none",
      });
  } else {
    menu.addOptions(
      draft.guildEmojis.slice(0, 25).map((emoji) => ({
        label: emoji.name.slice(0, 100),
        value: emoji.id,
        emoji: {
          id: emoji.id,
          name: emoji.name,
          animated: emoji.animated,
        },
      })),
    );
  }

  return new ActionRowBuilder<StringSelectMenuBuilder>()
    .addComponents(menu);
}

function buildEditor(
  draftId: string,
  draft: Draft,
) {
  const pageSize = 23;

  const pageCount = Math.max(
    1,
    Math.ceil(EMBED_TEMPLATES.length / pageSize),
  );

  draft.templatePage = Math.min(
    Math.max(draft.templatePage, 0),
    pageCount - 1,
  );

  const pageStart = draft.templatePage * pageSize;

  const pageTemplates = EMBED_TEMPLATES.slice(
    pageStart,
    pageStart + pageSize,
  );

  const templateOptions: Array<{
    label: string;
    value: string;
    default: boolean;
  }> = pageTemplates.map((item) => ({
    label: draft.language === "ar" ? item.ar : item.en,
    value: item.value,
    default: item.value === draft.template,
  }));

  if (draft.templatePage > 0) {
    templateOptions.unshift({
      label:
        draft.language === "ar"
          ? "الصفحة السابقة"
          : "Previous page",
      value: "__previous",
      default: false,
    });
  }

  if (draft.templatePage < pageCount - 1) {
    templateOptions.push({
      label:
        draft.language === "ar"
          ? "الصفحة التالية"
          : "Next page",
      value: "__next",
      default: false,
    });
  }

  const templateMenu = new StringSelectMenuBuilder()
    .setCustomId(`embed_template:${draftId}`)
    .setPlaceholder(
      draft.language === "ar"
        ? `القوالب (${draft.templatePage + 1}/${pageCount})`
        : `Templates (${draft.templatePage + 1}/${pageCount})`,
    )
    .addOptions(templateOptions);

  const editorActions = new StringSelectMenuBuilder()
    .setCustomId(`embed_editor_action:${draftId}`)
    .setPlaceholder(tr(draft, "manageFields"))
    .addOptions(
      { label: tr(draft, "titleButton"), value: "title" },
      {
        label: tr(draft, "descriptionButton"),
        value: "description",
      },
      { label: tr(draft, "authorButton"), value: "author" },
      { label: tr(draft, "footerButton"), value: "footer" },
      {
        label: tr(draft, "separatorsButton"),
        value: "separators",
      },
      { label: tr(draft, "imageButton"), value: "image" },
      {
        label: tr(draft, "thumbnailButton"),
        value: "thumbnail",
      },
      { label: tr(draft, "colorButton"), value: "color" },
      {
        label: tr(draft, "timestampButton"),
        value: "timestamp",
      },
      { label: tr(draft, "emojiTitle"), value: "emoji-title" },
      {
        label: tr(draft, "emojiDescription"),
        value: "emoji-description",
      },
      { label: tr(draft, "emojiAuthor"), value: "emoji-author" },
      { label: tr(draft, "emojiFooter"), value: "emoji-footer" },
      {
        label: tr(draft, "emojiFieldName"),
        value: "emoji-field-name",
      },
      {
        label: tr(draft, "emojiFieldValue"),
        value: "emoji-field-value",
      },
      { label: tr(draft, "addField"), value: "add" },
      { label: tr(draft, "addInline"), value: "add-inline" },
      { label: tr(draft, "editField"), value: "edit" },
      { label: tr(draft, "deleteField"), value: "delete" },
      { label: tr(draft, "moveFieldUp"), value: "up" },
      { label: tr(draft, "moveFieldDown"), value: "down" },
      { label: tr(draft, "clearFields"), value: "clear" },
    );

  const fields = draft.style.fields ?? [];

  const fieldSelector = new StringSelectMenuBuilder()
    .setCustomId(`embed_field_select:${draftId}`)
    .setPlaceholder(tr(draft, "selectField"))
    .setDisabled(fields.length === 0);

  const saveRow = new ActionRowBuilder<ButtonBuilder>()
    .addComponents(
      new ButtonBuilder()
        .setCustomId(`embed_save:${draftId}`)
        .setLabel(tr(draft, "save"))
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId(`embed_cancel:${draftId}`)
        .setLabel(tr(draft, "cancel"))
        .setStyle(ButtonStyle.Secondary),
    );

  if (draft.pendingEmojiTarget) {
    return {
      components: [
        buildPreview(draft.style, draft),
        new ActionRowBuilder<StringSelectMenuBuilder>()
          .addComponents(templateMenu),
        new ActionRowBuilder<StringSelectMenuBuilder>()
          .addComponents(editorActions),
        buildEmojiMenu(draftId, draft),
        saveRow,
      ],
    };
  }

  if (fields.length > 0) {
    fieldSelector.addOptions(
      fields.map((field, index) => ({
        label: `${index + 1}. ${field.name}`.slice(0, 100),
        description: field.value.slice(0, 100),
        value: String(index),
        default: index === draft.selectedFieldIndex,
      })),
    );
  } else {
    fieldSelector.addOptions({
      label: tr(draft, "noFields"),
      value: "none",
    });
  }

  return {
    components: [
      buildPreview(draft.style, draft),
      new ActionRowBuilder<StringSelectMenuBuilder>()
        .addComponents(templateMenu),
      new ActionRowBuilder<StringSelectMenuBuilder>()
        .addComponents(editorActions),
      new ActionRowBuilder<StringSelectMenuBuilder>()
        .addComponents(fieldSelector),
      saveRow,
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
      new ActionRowBuilder<TextInputBuilder>()
        .addComponents(input),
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
      new TextDisplayBuilder().setContent(
        `## ${title}\n${description}`,
      ),
    );
}

function getDraftId(
  customId: string,
): string | undefined {
  const parts = customId.split(":");
  const prefix = parts[0];

  if (
    prefix === "embed_template" ||
    prefix === "embed_field_select" ||
    prefix === "embed_field_action" ||
    prefix === "embed_editor_action" ||
    prefix === "embed_emoji_select" ||
    prefix === "embed_save" ||
    prefix === "embed_cancel"
  ) {
    return parts[1];
  }

  if (prefix === "embed_modal") {
    return parts[2];
  }

  return undefined;
}

function buildEditorModal(
  draftId: string,
  draft: Draft,
  action: string,
): ModalBuilder | null {
  switch (action) {
    case "title":
      return createModal(
        draftId,
        "title",
        tr(draft, "editTitle"),
        [
          createInput(
            "value",
            tr(draft, "titleLabel"),
            draft.style.title,
            TextInputStyle.Short,
            false,
            256,
          ),
        ],
      );

    case "description":
      return createModal(
        draftId,
        "description",
        tr(draft, "editDescription"),
        [
          createInput(
            "value",
            tr(draft, "descriptionLabel"),
            draft.style.description,
            TextInputStyle.Paragraph,
            false,
            4000,
          ),
        ],
      );

    case "author":
      return createModal(
        draftId,
        "author",
        tr(draft, "editAuthor"),
        [
          createInput(
            "name",
            tr(draft, "authorName"),
            draft.style.author?.name,
            TextInputStyle.Short,
            false,
            256,
          ),
          createInput(
            "url",
            tr(draft, "authorUrl"),
            draft.style.author?.url,
            TextInputStyle.Short,
            false,
            500,
          ),
          createInput(
            "icon",
            tr(draft, "authorIcon"),
            draft.style.author?.iconURL,
            TextInputStyle.Short,
            false,
            500,
          ),
        ],
      );

    case "footer":
      return createModal(
        draftId,
        "footer",
        tr(draft, "editFooter"),
        [
          createInput(
            "text",
            tr(draft, "footerText"),
            draft.style.footer?.text,
            TextInputStyle.Short,
            false,
            2048,
          ),
          createInput(
            "icon",
            tr(draft, "footerIcon"),
            draft.style.footer?.iconURL,
            TextInputStyle.Short,
            false,
            500,
          ),
        ],
      );

    case "separators":
      return createModal(
        draftId,
        "separators",
        tr(draft, "editSeparators"),
        [
          createInput(
            "positions",
            tr(draft, "separatorPositions"),
            (
              draft.style.separators ??
              DEFAULT_EMBED_SEPARATORS
            ).join(", "),
            TextInputStyle.Short,
            false,
            300,
          ),
        ],
      );

    case "image":
    case "thumbnail":
      return createModal(
        draftId,
        action,
        action === "image"
          ? tr(draft, "editImage")
          : tr(draft, "editThumbnail"),
        [
          createInput(
            "url",
            action === "image"
              ? tr(draft, "imageUrl")
              : tr(draft, "thumbnailUrl"),
            action === "image"
              ? draft.style.image
              : draft.style.thumbnail,
            TextInputStyle.Short,
            false,
            500,
          ),
        ],
      );

    case "color":
      return createModal(
        draftId,
        "color",
        tr(draft, "editColor"),
        [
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
        ],
      );

    case "field":
    case "inline":
      return createModal(
        draftId,
        action,
        action === "inline"
          ? tr(draft, "addInlineTitle")
          : tr(draft, "addFieldTitle"),
        [
          createInput(
            "name",
            tr(draft, "fieldName"),
            undefined,
            TextInputStyle.Short,
            true,
            256,
          ),
          createInput(
            "value",
            tr(draft, "fieldValue"),
            undefined,
            TextInputStyle.Paragraph,
            true,
            1024,
          ),
        ],
      );

    case "edit-field": {
      const index = draft.selectedFieldIndex;

      const field =
        index === undefined
          ? undefined
          : draft.style.fields?.[index];

      if (!field) return null;

      return createModal(
        draftId,
        "edit-field",
        tr(draft, "editFieldTitle"),
        [
          createInput(
            "name",
            tr(draft, "fieldName"),
            field.name,
            TextInputStyle.Short,
            true,
            256,
          ),
          createInput(
            "value",
            tr(draft, "fieldValue"),
            field.value,
            TextInputStyle.Paragraph,
            true,
            1024,
          ),
        ],
      );
    }

    default:
      return null;
  }
}

export const embedCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("embed")
    .setDescription("Open the Gamblias embed editor.")
    .setDefaultMemberPermissions(
      PermissionFlagsBits.ManageGuild.toString(),
    ),

  async execute(
    interaction: ChatInputCommandInteraction,
  ) {
    if (!interaction.guild) {
      await interaction.reply({
        content: "This command can only be used inside a server.",
        ephemeral: true,
      });

      return;
    }

    if (
      !interaction.memberPermissions?.has(
        PermissionFlagsBits.ManageGuild,
      )
    ) {
      await interaction.reply({
        content: "You need Manage Server permission to use this command.",
        ephemeral: true,
      });

      return;
    }

    const language = await getGuildLanguageOrDefault(
      interaction.guild.id,
    );

    let guildEmojis: GuildEmojiOption[] = [];

    try {
      const fetchedEmojis =
        await interaction.guild.emojis.fetch();

      guildEmojis = fetchedEmojis
        .map((emoji) => ({
          id: emoji.id,
          name: emoji.name ?? "emoji",
          animated: emoji.animated,
        }))
        .slice(0, 25);
    } catch (error) {
      console.error(
        "Embed Studio emoji fetch error:",
        error,
      );
    }

    const draftId = interaction.id.slice(-12);
    const template: EmbedTemplate = "warning";

    const draft: Draft = {
      userId: interaction.user.id,
      guildId: interaction.guild.id,
      template,
      language,
      guildEmojis,
      templatePage: 0,
      style: structuredClone(
        getEmbedStyle(interaction.guild.id, template) ?? {},
      ),
    };

    drafts.set(draftId, draft);

    await interaction.reply({
      ...buildEditor(draftId, draft),
      flags:
        MessageFlags.Ephemeral |
        MessageFlags.IsComponentsV2,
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

  if (!draftId) return false;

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
    if (prefix === "embed_template") {
      const selected = interaction.values[0];

      if (
        selected === "__next" ||
        selected === "__previous"
      ) {
        const pageCount = Math.max(
          1,
          Math.ceil(EMBED_TEMPLATES.length / 23),
        );

        draft.templatePage = Math.max(
          0,
          Math.min(
            pageCount - 1,
            draft.templatePage +
              (selected === "__next" ? 1 : -1),
          ),
        );

        await interaction.update(
          buildEditor(draftId, draft),
        );

        return true;
      }

      const template = selected as EmbedTemplate;

      if (
        !EMBED_TEMPLATES.some(
          (item) => item.value === template,
        )
      ) {
        await interaction.reply({
          content: tr(draft, "unknownTemplate"),
          ephemeral: true,
        });

        return true;
      }

      draft.template = template;

      draft.templatePage = Math.floor(
        EMBED_TEMPLATES.findIndex(
          (item) => item.value === template,
        ) / 23,
      );

      draft.selectedFieldIndex = undefined;
      draft.pendingEmojiTarget = undefined;

      draft.style = structuredClone(
        getEmbedStyle(draft.guildId, template) ?? {},
      );

      await interaction.update(
        buildEditor(draftId, draft),
      );

      return true;
    }

    if (prefix === "embed_emoji_select") {
      const emoji = draft.guildEmojis.find(
        (item) => item.id === interaction.values[0],
      );

      if (!emoji || !insertEmoji(draft, emoji)) {
        await interaction.reply({
          content: tr(draft, "emojiInsertFailed"),
          ephemeral: true,
        });

        return true;
      }

      await interaction.update(
        buildEditor(draftId, draft),
      );

      return true;
    }

    if (prefix === "embed_field_select") {
      const index = Number(interaction.values[0]);

      if (
        !Number.isInteger(index) ||
        index < 0 ||
        index >= (draft.style.fields?.length ?? 0)
      ) {
        await interaction.reply({
          content: tr(draft, "chooseFieldFirst"),
          ephemeral: true,
        });

        return true;
      }

      draft.selectedFieldIndex = index;

      await interaction.update(
        buildEditor(draftId, draft),
      );

      return true;
    }

    if (prefix === "embed_editor_action") {
      const action = interaction.values[0];

      if (action.startsWith("emoji-")) {
        const target = action.slice(6) as EmojiTarget;

        if (draft.guildEmojis.length === 0) {
          await interaction.reply({
            content: tr(draft, "noGuildEmojis"),
            ephemeral: true,
          });

          return true;
        }

        if (
          (target === "field-name" ||
            target === "field-value") &&
          (
            draft.selectedFieldIndex === undefined ||
            !draft.style.fields?.[draft.selectedFieldIndex]
          )
        ) {
          await interaction.reply({
            content: tr(draft, "chooseFieldFirst"),
            ephemeral: true,
          });

          return true;
        }

        draft.pendingEmojiTarget = target;

        await interaction.update(
          buildEditor(draftId, draft),
        );

        return true;
      }

      if (action === "timestamp") {
        draft.style.timestamp = !draft.style.timestamp;

        await interaction.update(
          buildEditor(draftId, draft),
        );

        return true;
      }

      if (
        action === "add" ||
        action === "add-inline"
      ) {
        const modal = buildEditorModal(
          draftId,
          draft,
          action === "add" ? "field" : "inline",
        );

        if (!modal) return false;

        await interaction.showModal(modal);
        return true;
      }

      if (action === "clear") {
        draft.style.fields = [];
        draft.selectedFieldIndex = undefined;

        await interaction.update(
          buildEditor(draftId, draft),
        );

        return true;
      }

      if (
        ["edit", "delete", "up", "down"].includes(action)
      ) {
        const fields = draft.style.fields ?? [];
        const index = draft.selectedFieldIndex;

        if (
          index === undefined ||
          index < 0 ||
          index >= fields.length
        ) {
          await interaction.reply({
            content: tr(draft, "chooseFieldFirst"),
            ephemeral: true,
          });

          return true;
        }

        if (action === "edit") {
          const modal = buildEditorModal(
            draftId,
            draft,
            "edit-field",
          );

          if (!modal) return false;

          await interaction.showModal(modal);
          return true;
        }

        if (action === "delete") {
          fields.splice(index, 1);

          draft.selectedFieldIndex =
            fields.length === 0
              ? undefined
              : Math.min(index, fields.length - 1);
        } else if (action === "up" && index > 0) {
          [fields[index - 1], fields[index]] = [
            fields[index],
            fields[index - 1],
          ];

          draft.selectedFieldIndex = index - 1;
        } else if (
          action === "down" &&
          index < fields.length - 1
        ) {
          [fields[index + 1], fields[index]] = [
            fields[index],
            fields[index + 1],
          ];

          draft.selectedFieldIndex = index + 1;
        }

        await interaction.update(
          buildEditor(draftId, draft),
        );

        return true;
      }

      const modal = buildEditorModal(
        draftId,
        draft,
        action,
      );

      if (!modal) return false;

      await interaction.showModal(modal);
      return true;
    }

    return false;
  }

  if (interaction.isButton()) {
    if (prefix === "embed_save") {
      saveEmbedStyle(
        draft.guildId,
        draft.template,
        draft.style,
      );

      drafts.delete(draftId);

      const template = EMBED_TEMPLATES.find(
        (item) => item.value === draft.template,
      );

      const templateName = template
        ? draft.language === "ar"
          ? template.ar
          : template.en
        : draft.template;

      await interaction.update({
        components: [
          createStatusContainer(
            tr(draft, "saved"),
            tr(draft, "savedDescription", {
              template: templateName,
            }),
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

    return false;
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

        if (
          (url && !validUrl(url)) ||
          (iconURL && !validUrl(iconURL))
        ) {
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
          ...new Set(
            raw
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean),
          ),
        ];

        const invalid = positions.filter(
          (item) =>
            !SEPARATOR_POSITIONS.includes(
              item as EmbedSeparatorPosition,
            ),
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

        draft.style.separators =
          positions as EmbedSeparatorPosition[];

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

        draft.style.color = Number.parseInt(
          normalized,
          16,
        );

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

        draft.selectedFieldIndex =
          draft.style.fields.length - 1;

        break;
      }

      case "edit-field": {
        const index = draft.selectedFieldIndex;

        const field =
          index === undefined
            ? undefined
            : draft.style.fields?.[index];

        if (!field) {
          await interaction.reply({
            content: tr(draft, "chooseFieldFirst"),
            ephemeral: true,
          });

          return true;
        }

        field.name = get("name");
        field.value = get("value");

        break;
      }

      default:
        return false;
    }

    await interaction.update(
      buildEditor(draftId, draft),
    );

    return true;
  }

  return false;
}
