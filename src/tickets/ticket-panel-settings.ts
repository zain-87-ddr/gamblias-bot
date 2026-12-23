
import {
  mkdir,
  readFile,
  writeFile,
} from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export type TicketPanelLanguageSettings = {
  title: string;
  description: string;
  footer: string;
  languageButton: string;
  languageEmoji: string;
  servicesTitle: string;
  servicesDescription: string;
};

export type TicketPanelSettings = {
  color: number;
  arabic: TicketPanelLanguageSettings;
  english: TicketPanelLanguageSettings;
};

const DATA_PATH = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../data/ticket-panel-settings.json",
);

const defaults: TicketPanelSettings = {
  color: 0x5865f2,
  arabic: {
    title: "نظام التذاكر",
    description: "مرحبًا بك في مركز الدعم.\nاختار اللغة للمتابعة.",
    footer: "نظام الدعم",
    languageButton: "العربية",
    languageEmoji: "",
    servicesTitle: "اختار الخدمة",
    servicesDescription: "اختار نوع التذكرة المناسب لطلبك.",
  },
  english: {
    title: "Support Center",
    description: "Welcome to our support center.\nChoose a language to continue.",
    footer: "Support System",
    languageButton: "English",
    languageEmoji: "",
    servicesTitle: "Choose a Service",
    servicesDescription: "Select the ticket type that matches your request.",
  },
};

type Store = Record<string, TicketPanelSettings>;

let cache: Store | undefined;
let queue: Promise<void> = Promise.resolve();

function cloneDefaults(): TicketPanelSettings {
  return structuredClone(defaults);
}

async function load(): Promise<Store> {
  if (cache) return cache;

  try {
    const raw = await readFile(DATA_PATH, "utf8");
    const parsed: unknown = JSON.parse(raw);

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Invalid ticket panel settings file.");
    }

    cache = parsed as Store;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      throw error;
    }

    cache = {};
  }

  return cache;
}

async function save(store: Store): Promise<void> {
  await mkdir(dirname(DATA_PATH), { recursive: true });
  await writeFile(DATA_PATH, JSON.stringify(store, null, 2), "utf8");
}

export async function getTicketPanelSettings(
  guildId: string,
): Promise<TicketPanelSettings> {
  const store = await load();
  const saved = store[guildId];

  if (!saved) return cloneDefaults();

  return {
    color: Number.isInteger(saved.color) ? saved.color : defaults.color,
    arabic: { ...defaults.arabic, ...saved.arabic },
    english: { ...defaults.english, ...saved.english },
  };
}

export async function updateTicketPanelSettings(
  guildId: string,
  updates: Partial<TicketPanelSettings>,
): Promise<TicketPanelSettings> {
  let result!: TicketPanelSettings;

  const operation = queue.then(async () => {
    const store = await load();
    const current = await getTicketPanelSettings(guildId);

    result = {
      color: updates.color ?? current.color,
      arabic: { ...current.arabic, ...updates.arabic },
      english: { ...current.english, ...updates.english },
    };

    store[guildId] = result;
    await save(store);
  });

  queue = operation.catch(() => undefined);
  await operation;

  return result;
}

export async function resetTicketPanelSettings(
  guildId: string,
): Promise<void> {
  const operation = queue.then(async () => {
    const store = await load();
    delete store[guildId];
    await save(store);
  });

  queue = operation.catch(() => undefined);
  await operation;
}
