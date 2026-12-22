import {
  mkdir,
  readFile,
  rename,
  writeFile,
} from "node:fs/promises";

import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import type { GuildLanguage } from "../settings/guild-settings.ts";

const DATA_PATH = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../data/ticket-languages.json",
);

type TicketLanguageStore = Record<string, GuildLanguage>;

let storePromise: Promise<TicketLanguageStore> | undefined;
let operationQueue: Promise<void> = Promise.resolve();

async function loadStore(): Promise<TicketLanguageStore> {
  try {
    const content = await readFile(DATA_PATH, "utf8");
    const parsed: unknown = JSON.parse(content);

    if (
      typeof parsed !== "object" ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      throw new Error("Invalid ticket language store.");
    }

    const store: TicketLanguageStore = {};

    for (const [channelId, language] of Object.entries(parsed)) {
      if (language === "ar" || language === "en") {
        store[channelId] = language;
      }
    }

    return store;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return {};
    }

    throw error;
  }
}

async function getStore(): Promise<TicketLanguageStore> {
  storePromise ??= loadStore();
  return storePromise;
}

async function persistStore(
  store: TicketLanguageStore,
): Promise<void> {
  await mkdir(dirname(DATA_PATH), { recursive: true });

  const temporaryPath = `${DATA_PATH}.${process.pid}.tmp`;

  await writeFile(
    temporaryPath,
    `${JSON.stringify(store, null, 2)}\n`,
    "utf8",
  );

  await rename(temporaryPath, DATA_PATH);
}

export async function getTicketLanguage(
  channelId: string,
): Promise<GuildLanguage | null> {
  const store = await getStore();
  return store[channelId] ?? null;
}

export function setTicketLanguage(
  channelId: string,
  language: GuildLanguage,
): Promise<void> {
  const operation = operationQueue.then(async () => {
    const store = await getStore();
    store[channelId] = language;
    await persistStore(store);
  });

  operationQueue = operation.then(
    () => undefined,
    () => undefined,
  );

  return operation;
}

export function deleteTicketLanguage(
  channelId: string,
): Promise<void> {
  const operation = operationQueue.then(async () => {
    const store = await getStore();
    delete store[channelId];
    await persistStore(store);
  });

  operationQueue = operation.then(
    () => undefined,
    () => undefined,
  );

  return operation;
}
