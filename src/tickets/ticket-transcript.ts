import {
  AttachmentBuilder,
  type TextChannel,
} from "discord.js";

export async function createTicketTranscript(
  channel: TextChannel,
): Promise<AttachmentBuilder> {
  const messages: string[] = [];
  let before: string | undefined;

  while (true) {
    const batch = await channel.messages.fetch({
      limit: 100,
      ...(before ? { before } : {}),
    });

    if (batch.size === 0) {
      break;
    }

    // Discord returns the newest messages first.
    // Keep that order here, then reverse everything once at the end.
    for (const message of batch.values()) {
      const timestamp = message.createdAt.toISOString();
      const author =
        `${message.author.tag} (${message.author.id})`;

      const content =
        message.content || "[No text content]";

      const attachments = message.attachments.size > 0
        ? `\nAttachments:\n${[...message.attachments.values()]
            .map((attachment) => attachment.url)
            .join("\n")}`
        : "";

      const embeds = message.embeds.length > 0
        ? `\nEmbeds: ${message.embeds.length}`
        : "";

      messages.push(
        `[${timestamp}] ${author}\n${content}${attachments}${embeds}`,
      );
    }

    before = batch.last()?.id;

    if (batch.size < 100 || !before) {
      break;
    }
  }

  const transcript = [
    `Ticket: #${channel.name}`,
    `Channel ID: ${channel.id}`,
    `Guild: ${channel.guild.name}`,
    `Generated: ${new Date().toISOString()}`,
    "",
    ...messages.reverse(),
  ].join("\n\n");

  return new AttachmentBuilder(
    Buffer.from(transcript, "utf8"),
    {
      name: `ticket-${channel.id}-transcript.txt`,
    },
  );
}
