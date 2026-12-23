
import {
  mkdir,
  readFile,
  rename,
  writeFile,
} from "node:fs/promises";

import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import type { GuildLanguage } from "../settings/guild-settings.ts";

export type TicketStatus =
  | "open"
  | "claimed"
  | "closed";

export type TicketRecord = {
  guildId: string;
  channelId: string;
  ownerId: string;
  type: string;
  language: GuildLanguage;
  status: TicketStatus;
  claimedBy?: string;
  createdAt: number;
  updatedAt: number;
  closedAt?: number;
};

export type TicketGuildConfig = {
  categoryId?: string;
  staffRoleId?: string;
  panelChannelId?: string;
  updatedAt?: number;
};

type TicketStoreData = {
  guilds: Record<string, TicketGuildConfig>;
  tickets: Record<string, TicketRecord>;
};

const DATA_PATH = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../data/ticket-data.json",
);

const LEGACY_LANGUAGE_PATH = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../data/ticket-languages.json",
);

let storePromise: Promise<TicketStoreData> | undefined;
let operationQueue: Promise<void> = Promise.resolve();

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isLanguage(
  value: unknown,
): value is GuildLanguage {
  return value === "ar" || value === "en";
}

function isTicketStatus(
  value: unknown,
): value is TicketStatus {
  return (
    value === "open" ||
    value === "claimed" ||
    value === "closed"
  );
}

function createEmptyStore(): TicketStoreData {
  return {
    guilds: {},
    tickets: {},
  };
}

async function loadLegacyLanguages(
  store: TicketStoreData,
): Promise<void> {
  try {
    const content = await readFile(
      LEGACY_LANGUAGE_PATH,
      "utf8",
    );

    const parsed: unknown = JSON.parse(content);

    if (!isRecord(parsed)) {
      return;
    }

    for (const [channelId, language] of Object.entries(parsed)) {
      if (!isLanguage(language)) {
        continue;
      }

      const existing = store.tickets[channelId];

      if (existing) {
        existing.language = language;
        continue;
      }

      // Preserve old ticket-language records until their
      // full metadata is available from the ticket channel.
    }
  } catch (error) {
    if (
      (error as NodeJS.ErrnoException).code !== "ENOENT"
    ) {
      throw error;
    }
  }
}

async function loadStore(): Promise<TicketStoreData> {
  try {
    const content = await readFile(DATA_PATH, "utf8");
    const parsed: unknown = JSON.parse(content);

    if (!isRecord(parsed)) {
      throw new Error("Invalid ticket data file.");
    }

    const store = createEmptyStore();

    if (isRecord(parsed.guilds)) {
      for (const [guildId, rawConfig] of Object.entries(
        parsed.guilds,
      )) {
        if (!isRecord(rawConfig)) {
          continue;
        }

        store.guilds[guildId] = {
          ...(typeof rawConfig.categoryId === "string"
            ? { categoryId: rawConfig.categoryId }
            : {}),
          ...(typeof rawConfig.staffRoleId === "string"
            ? { staffRoleId: rawConfig.staffRoleId }
            : {}),
          ...(typeof rawConfig.panelChannelId === "string"
            ? { panelChannelId: rawConfig.panelChannelId }
            : {}),
          ...(typeof rawConfig.updatedAt === "number"
            ? { updatedAt: rawConfig.updatedAt }
            : {}),
        };
      }
    }

    if (isRecord(parsed.tickets)) {
      for (const [channelId, rawTicket] of Object.entries(
        parsed.tickets,
      )) {
        if (!isRecord(rawTicket)) {
          continue;
        }

        if (
          typeof rawTicket.guildId !== "string" ||
          typeof rawTicket.ownerId !== "string" ||
          typeof rawTicket.type !== "string" ||
          !isLanguage(rawTicket.language) ||
          !isTicketStatus(rawTicket.status) ||
          typeof rawTicket.createdAt !== "number"
        ) {
          continue;
        }

        store.tickets[channelId] = {
          guildId: rawTicket.guildId,
          channelId,
          ownerId: rawTicket.ownerId,
          type: rawTicket.type,
          language: rawTicket.language,
          status: rawTicket.status,
          ...(typeof rawTicket.claimedBy === "string"
            ? { claimedBy: rawTicket.claimedBy }
            : {}),
          createdAt: rawTicket.createdAt,
          updatedAt:
            typeof rawTicket.updatedAt === "number"
              ? rawTicket.updatedAt
              : rawTicket.createdAt,
          ...(typeof rawTicket.closedAt === "number"
            ? { closedAt: rawTicket.closedAt }
            : {}),
        };
      }
    }

    await loadLegacyLanguages(store);

    return store;
  } catch (error) {
    if (
      (error as NodeJS.ErrnoException).code === "ENOENT"
    ) {
      const store = createEmptyStore();

      await loadLegacyLanguages(store);

      return store;
    }

    throw error;
  }
}

async function getStore(): Promise<TicketStoreData> {
  storePromise ??= loadStore();
  return storePromise;
}

async function persistStore(
  store: TicketStoreData,
): Promise<void> {
  await mkdir(dirname(DATA_PATH), {
    recursive: true,
  });

  const temporaryPath = `${DATA_PATH}.${process.pid}.tmp`;

  await writeFile(
    temporaryPath,
    `${JSON.stringify(store, null, 2)}\n`,
    "utf8",
  );

  await rename(
    temporaryPath,
    DATA_PATH,
  );
}

function updateStore<T>(
  updater: (store: TicketStoreData) => T,
): Promise<T> {
  const operation = operationQueue.then(async () => {
    const store = await getStore();
    const result = updater(store);

    await persistStore(store);

    return result;
  });

  operationQueue = operation.then(
    () => undefined,
    () => undefined,
  );

  return operation;
}

/*
 * =========================
 * Guild Configuration
 * =========================
 */

export async function getTicketGuildConfig(
  guildId: string,
): Promise<TicketGuildConfig> {
  const store = await getStore();

  return {
    ...(store.guilds[guildId] ?? {}),
  };
}

export function setTicketGuildConfig(
  guildId: string,
  config: Partial<TicketGuildConfig>,
): Promise<TicketGuildConfig> {
  return updateStore((store) => {
    const previous = store.guilds[guildId] ?? {};

    const updated: TicketGuildConfig = {
      ...previous,
      ...config,
      updatedAt: Date.now(),
    };

    store.guilds[guildId] = updated;

    return { ...updated };
  });
}

/*
 * =========================
 * Ticket Language
 * =========================
 */

export async function getTicketLanguage(
  channelId: string,
): Promise<GuildLanguage | null> {
  const store = await getStore();

  return store.tickets[channelId]?.language ?? null;
}

export function setTicketLanguage(
  channelId: string,
  language: GuildLanguage,
): Promise<void> {
  return updateStore((store) => {
    const ticket = store.tickets[channelId];

    if (ticket) {
      ticket.language = language;
      ticket.updatedAt = Date.now();
    }
  });
}

export function deleteTicketLanguage(
  channelId: string,
): Promise<void> {
  return updateStore((store) => {
    const ticket = store.tickets[channelId];

    if (ticket) {
      delete store.tickets[channelId];
    }
  });
}

/*
 * =========================
 * Ticket Records
 * =========================
 */

export async function getTicketRecord(
  channelId: string,
): Promise<TicketRecord | null> {
  const store = await getStore();
  const ticket = store.tickets[channelId];

  return ticket ? { ...ticket } : null;
}

export function createTicketRecord(
  record: Omit<
    TicketRecord,
    "createdAt" | "updatedAt"
  >,
): Promise<TicketRecord> {
  return updateStore((store) => {
    if (store.tickets[record.channelId]) {
      throw new Error(
        `Ticket record already exists for channel ${record.channelId}.`,
      );
    }

    const now = Date.now();

    const ticket: TicketRecord = {
      ...record,
      createdAt: now,
      updatedAt: now,
    };

    store.tickets[record.channelId] = ticket;

    return { ...ticket };
  });
}

export function updateTicketRecord(
  channelId: string,
  changes: Partial<
    Pick<
      TicketRecord,
      | "status"
      | "claimedBy"
      | "language"
      | "type"
      | "ownerId"
    >
  >,
): Promise<TicketRecord | null> {
  return updateStore((store) => {
    const ticket = store.tickets[channelId];

    if (!ticket) {
      return null;
    }

    Object.assign(ticket, changes);

    if (changes.status === "closed") {
      ticket.closedAt = Date.now();
    }

    if (
      changes.status === "open" ||
      changes.status === "claimed"
    ) {
      delete ticket.closedAt;
    }

    if (
      changes.status === "open" &&
      !("claimedBy" in changes)
    ) {
      delete ticket.claimedBy;
    }

    ticket.updatedAt = Date.now();

    return { ...ticket };
  });
}

export function deleteTicketRecord(
  channelId: string,
): Promise<void> {
  return updateStore((store) => {
    delete store.tickets[channelId];
  });
}

export async function findOpenTicketByOwner(
  guildId: string,
  ownerId: string,
): Promise<TicketRecord | null> {
  const store = await getStore();

  const ticket = Object.values(store.tickets).find(
    (item) =>
      item.guildId === guildId &&
      item.ownerId === ownerId &&
      item.status !== "closed",
  );

  return ticket ? { ...ticket } : null;
}

export async function getGuildTickets(
  guildId: string,
): Promise<TicketRecord[]> {
  const store = await getStore();

  return Object.values(store.tickets)
    .filter((ticket) => ticket.guildId === guildId)
    .map((ticket) => ({ ...ticket }));
}
