
import {
  BaseGuildTextChannel,
  EmbedBuilder,
  Events,
  Message,
  MessageFlags,
  ThreadChannel,
  TextDisplayBuilder,
  type Client,
} from "discord.js";

import {
  applyEmbedStyle,
} from "./store.ts";

import {
  renderEmbedContainer,
} from "./render.ts";

import {
  mergeActionRowsIntoContainers,
} from "./components.ts";

function createSystemEmbed(
  content: string,
  guildId?: string | null,
): EmbedBuilder {
  const safeContent =
    content.length > 3900
      ? `${content.slice(0, 3890)}...`
      : content;

  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle("Gamblias")
    .setDescription(safeContent)
    .setTimestamp();

  if (!guildId) {
    return embed;
  }

  return applyEmbedStyle(
    guildId,
    "system",
    embed,
    {
      content: safeContent,
    },
  );
}

function getFlags(value: any): number {
  if (typeof value === "number") {
    return value;
  }

  if (
    value &&
    typeof value.bitfield === "number"
  ) {
    return value.bitfield;
  }

  return 0;
}

function convertToComponentsV2(
  payload: any,
  guildId?: string | null,
  convertContentOnly = true,
): any {
  if (typeof payload === "string") {
    if (!convertContentOnly) {
      return payload;
    }

    return {
      components: [
        renderEmbedContainer(
          createSystemEmbed(payload, guildId),
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    };
  }

  if (
    !payload ||
    typeof payload !== "object"
  ) {
    return payload;
  }

  const originalFlags = getFlags(
    payload.flags,
  );

  /*
   * Components V2 موجود بالفعل:
   * نراجع المكونات الداخلية ونضم الأزرار للـContainer.
   */
  if (
    originalFlags & MessageFlags.IsComponentsV2
  ) {
    if (!Array.isArray(payload.components)) {
      return payload;
    }

    return {
      ...payload,
      components: mergeActionRowsIntoContainers(
        payload.components,
      ),
    };
  }

  const existingEmbeds = Array.isArray(
    payload.embeds,
  )
    ? payload.embeds
    : [];

  const content =
    typeof payload.content === "string"
      ? payload.content
      : "";

  const existingComponents = Array.isArray(
    payload.components,
  )
    ? payload.components
    : [];

  const hasComponents =
    existingComponents.length > 0;

  /*
   * لا نغيّر الرسائل النصية العادية
   * التي لا تحتوي على Embeds أو Components.
   */
  if (
    existingEmbeds.length === 0 &&
    !content.trim() &&
    !hasComponents
  ) {
    return payload;
  }

  /*
   * channel.send يحتفظ بالرسائل النصية العادية،
   * لكن لو فيها أزرار أو قوائم نحول واجهتها.
   */
  if (
    existingEmbeds.length === 0 &&
    !convertContentOnly &&
    !hasComponents
  ) {
    return payload;
  }

  const components: any[] = [];

  /*
   * الرسالة التي تحتوي على Embed موجود:
   * نحافظ على النص الإضافي.
   */
  if (
    existingEmbeds.length > 0 &&
    content.trim()
  ) {
    components.push(
      new TextDisplayBuilder().setContent(
        content,
      ),
    );
  }

  /*
   * تحويل الـEmbeds القديمة إلى Containers.
   */
  if (existingEmbeds.length > 0) {
    for (const embed of existingEmbeds) {
      components.push(
        renderEmbedContainer(embed),
      );
    }
  } else if (content.trim()) {
    /*
     * الرسائل النصية في Interaction
     * تتحول إلى تصميم النظام.
     *
     * أما رسائل القنوات النصية العادية
     * التي لا تحتوي على Components فتظل كما هي.
     */
    if (convertContentOnly) {
      components.push(
        renderEmbedContainer(
          createSystemEmbed(content, guildId),
        ),
      );
    } else {
      components.push(
        new TextDisplayBuilder().setContent(
          content,
        ),
      );
    }
  }

  /*
   * إضافة الأزرار والقوائم القديمة.
   * سيتم وضع Action Rows داخل Containers.
   */
  components.push(
    ...existingComponents,
  );

  const normalizedComponents =
    mergeActionRowsIntoContainers(
      components,
    );

  const flags =
    originalFlags |
    MessageFlags.IsComponentsV2 |
    (
      payload.ephemeral === true
        ? MessageFlags.Ephemeral
        : 0
    );

  const converted = {
    ...payload,
    components: normalizedComponents,
    flags,
  };

  delete converted.content;
  delete converted.embeds;
  delete converted.ephemeral;

  return converted;
}

function installChannelSendPolicy(
  prototype: any,
): void {
  const originalSend = prototype.send;

  if (typeof originalSend !== "function") {
    return;
  }

  prototype.send = function (
    payload: any,
    ...args: any[]
  ) {
    return originalSend.call(
      this,
      convertToComponentsV2(
        payload,
        this.guildId ?? this.guild?.id,
        false,
      ),
      ...args,
    );
  };
}

let installed = false;

export function installEmbedPolicy(
  client: Client,
): void {
  if (installed) {
    return;
  }

  installed = true;

  /*
   * قنوات النص والإعلانات.
   * BaseGuildTextChannel يغطي النوعين.
   */
  installChannelSendPolicy(
    BaseGuildTextChannel.prototype,
  );

  /*
   * الـThreads لها prototype مستقل.
   */
  installChannelSendPolicy(
    ThreadChannel.prototype,
  );

  /*
   * اعتراض message.edit
   *
   * مهم لتحديث لوحة التكت بعد تعديل إعداداتها،
   * ولمنع رجوع الرسائل المعدّلة للتصميم القديم.
   */
  const messagePrototype =
    Message.prototype as any;

  const originalMessageEdit =
    messagePrototype.edit;

  if (
    typeof originalMessageEdit === "function"
  ) {
    messagePrototype.edit = function (
      payload: any,
      ...args: any[]
    ) {
      return originalMessageEdit.call(
        this,
        convertToComponentsV2(
          payload,
          this.guildId ?? this.guild?.id,
          true,
        ),
        ...args,
      );
    };
  }

  /*
   * اعتراض message.reply
   */
  client.on(
    Events.MessageCreate,
    (message) => {
      if (!message.guild) {
        return;
      }

      const originalReply =
        message.reply.bind(message);

      (message as any).reply = (
        payload: any,
        ...args: any[]
      ) => {
        return originalReply(
          convertToComponentsV2(
            payload,
            message.guildId,
            true,
          ),
          ...args,
        );
      };
    },
  );

  /*
   * اعتراض ردود الـInteractions
   */
  client.on(
    Events.InteractionCreate,
    (interaction) => {
      const methods = [
        "reply",
        "followUp",
        "editReply",
        "update",
      ] as const;

      for (const method of methods) {
        const original =
          (interaction as any)[method];

        if (typeof original !== "function") {
          continue;
        }

        const boundOriginal =
          original.bind(interaction);

        (interaction as any)[method] = (
          payload: any,
          ...args: any[]
        ) => {
          return boundOriginal(
            convertToComponentsV2(
              payload,
              interaction.guildId,
              true,
            ),
            ...args,
          );
        };
      }
    },
  );
}
