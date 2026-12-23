import {
  mkdir,
  readFile,
  rename,
  writeFile,
} from "node:fs/promises";

import {
  dirname,
  join,
} from "node:path";

import {
  fileURLToPath,
} from "node:url";

export type GuildLanguage = "ar" | "en";

export type GuildSettings = {
  language?: GuildLanguage;
  welcomeChannelId?: string;
  autoRoleRoleId?: string;
  setupCompletedAt?: number;
  updatedAt?: number;
};

type GuildSettingsStore = Record<string, GuildSettings>;

const DATA_PATH = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../data/guild-settings.json",
);

let storePromise: Promise<GuildSettingsStore> | undefined;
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

export function isGuildLanguage(
  value: unknown,
): value is GuildLanguage {
  return value === "ar" || value === "en";
}

async function loadStore(): Promise<GuildSettingsStore> {
  try {
    const content = await readFile(DATA_PATH, "utf8");
    const parsed: unknown = JSON.parse(content);

    if (!isRecord(parsed)) {
      throw new Error("Guild settings file must contain an object.");
    }

    const store: GuildSettingsStore = {};

    for (const [guildId, rawSettings] of Object.entries(parsed)) {
      if (!isRecord(rawSettings)) {
        throw new Error(
          `Invalid guild settings for guild ${guildId}.`,
        );
      }

      const language = rawSettings.language;
      const welcomeChannelId = rawSettings.welcomeChannelId;
      const autoRoleRoleId = rawSettings.autoRoleRoleId;

      if (
        language !== undefined &&
        !isGuildLanguage(language)
      ) {
        throw new Error(
          `Invalid language for guild ${guildId}.`,
        );
      }

      store[guildId] = {
        ...(language === undefined ? {} : { language }),
        ...(typeof welcomeChannelId === "string"
          ? { welcomeChannelId }
          : {}),
        ...(typeof autoRoleRoleId === "string"
          ? { autoRoleRoleId }
          : {}),
        ...(typeof rawSettings.setupCompletedAt === "number"
          ? { setupCompletedAt: rawSettings.setupCompletedAt }
          : {}),
        ...(typeof rawSettings.updatedAt === "number"
          ? { updatedAt: rawSettings.updatedAt }
          : {}),
      };
    }

    return store;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return {};
    }

    throw error;
  }
}

async function getStore(): Promise<GuildSettingsStore> {
  storePromise ??= loadStore();
  return storePromise;
}

async function persistStore(
  store: GuildSettingsStore,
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
  updater: (store: GuildSettingsStore) => T,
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

export async function getGuildSettings(
  guildId: string,
): Promise<GuildSettings> {
  const store = await getStore();

  return {
    ...(store[guildId] ?? {}),
  };
}

export async function getGuildLanguage(
  guildId: string,
): Promise<GuildLanguage | null> {
  const settings = await getGuildSettings(guildId);

  return settings.language ?? null;
}

export async function getGuildLanguageOrDefault(
  guildId: string,
): Promise<GuildLanguage> {
  return (await getGuildLanguage(guildId)) ?? "en";
}

export async function getWelcomeChannelId(
  guildId: string,
): Promise<string | null> {
  const settings = await getGuildSettings(guildId);

  return settings.welcomeChannelId ?? null;
}

export function setWelcomeChannelId(
  guildId: string,
  channelId: string,
): Promise<GuildSettings> {
  return updateStore((store) => {
    const now = Date.now();
    const previous = store[guildId] ?? {};

    const updated: GuildSettings = {
      ...previous,
      welcomeChannelId: channelId,
      updatedAt: now,
    };

    store[guildId] = updated;

    return { ...updated };
  });
}

export async function getAutoRoleRoleId(
  guildId: string,
): Promise<string | null> {
  const settings = await getGuildSettings(guildId);

  return settings.autoRoleRoleId ?? null;
}

export function setAutoRoleRoleId(
  guildId: string,
  roleId: string,
): Promise<GuildSettings> {
  return updateStore((store) => {
    const now = Date.now();
    const previous = store[guildId] ?? {};

    const updated: GuildSettings = {
      ...previous,
      autoRoleRoleId: roleId,
      updatedAt: now,
    };

    store[guildId] = updated;

    return { ...updated };
  });
}

export function removeAutoRoleRoleId(
  guildId: string,
): Promise<GuildSettings> {
  return updateStore((store) => {
    const now = Date.now();
    const previous = store[guildId] ?? {};
    const updated: GuildSettings = {
      ...previous,
      autoRoleRoleId: undefined,
      updatedAt: now,
    };

    delete updated.autoRoleRoleId;
    store[guildId] = updated;

    return { ...updated };
  });
}

export function setGuildLanguage(
  guildId: string,
  language: GuildLanguage,
): Promise<GuildSettings> {
  if (!isGuildLanguage(language)) {
    return Promise.reject(
      new Error(`Unsupported guild language: ${String(language)}`),
    );
  }

  return updateStore((store) => {
    const now = Date.now();
    const previous = store[guildId] ?? {};

    const updated: GuildSettings = {
      ...previous,
      language,
      setupCompletedAt: previous.setupCompletedAt ?? now,
      updatedAt: now,
    };

    store[guildId] = updated;

    return { ...updated };
  });
}
