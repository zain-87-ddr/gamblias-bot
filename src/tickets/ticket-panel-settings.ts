import {
  mkdir,
  readFile,
  writeFile,
} from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export type TicketPanelLanguage = "ar" | "en";
export type TicketPanelButtonStyle =
  | "primary"
  | "secondary"
  | "success"
  | "danger";

export type TicketServiceKey =
  | "complaint"
  | "staff_application"
  | "suggestion"
  | "girls_verification"
  | "inquiry";

export type TicketPanelLanguageSettings = {
  title: string;
  description: string;
  footer: string;
  languageButton: string;
  languageEmoji: string;
  languageButtonStyle: TicketPanelButtonStyle;
  servicesTitle: string;
  servicesDescription: string;
  servicesMenuPlaceholder: string;
};

export type TicketServiceLanguageSettings = {
  name: string;
  description: string;
  emoji: string;
};

export type TicketPanelSettings = {
  color: number;
  panelMessageId?: string;
  arabic: TicketPanelLanguageSettings;
  english: TicketPanelLanguageSettings;
  services: Record<
    TicketServiceKey,
    {
      ar: TicketServiceLanguageSettings;
      en: TicketServiceLanguageSettings;
    }
  >;
};

export type TicketPanelSettingsUpdate = {
  color?: number;
  panelMessageId?: string;
  arabic?: Partial<TicketPanelLanguageSettings>;
  english?: Partial<TicketPanelLanguageSettings>;
  services?: Partial<
    Record<
      TicketServiceKey,
      {
        ar?: Partial<TicketServiceLanguageSettings>;
        en?: Partial<TicketServiceLanguageSettings>;
      }
    >
  >;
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
    languageButtonStyle: "primary",
    servicesTitle: "اختار الخدمة",
    servicesDescription: "اختار نوع التذكرة المناسب لطلبك.",
    servicesMenuPlaceholder: "اختار الخدمة المطلوبة",
  },
  english: {
    title: "Support Center",
    description: "Welcome to our support center.\nChoose a language to continue.",
    footer: "Support System",
    languageButton: "English",
    languageEmoji: "",
    languageButtonStyle: "secondary",
    servicesTitle: "Choose a Service",
    servicesDescription: "Select the ticket type that matches your request.",
    servicesMenuPlaceholder: "Choose the required service",
  },
  services: {
    complaint: {
      ar: {
        name: "شكوى",
        description: "تقديم شكوى على عضو أو موقف داخل السيرفر",
        emoji: "",
      },
      en: {
        name: "Complaint",
        description: "Report a member or an incident in the server",
        emoji: "",
      },
    },
    staff_application: {
      ar: {
        name: "تقديم إدارة",
        description: "التقديم على فريق الإدارة",
        emoji: "",
      },
      en: {
        name: "Staff Application",
        description: "Apply to join the staff team",
        emoji: "",
      },
    },
    suggestion: {
      ar: {
        name: "اقتراح",
        description: "اقتراح لتطوير السيرفر",
        emoji: "",
      },
      en: {
        name: "Suggestion",
        description: "Suggest an improvement",
        emoji: "",
      },
    },
    girls_verification: {
      ar: {
        name: "توثيق بنات",
        description: "طلب توثيق الحساب كعضوة",
        emoji: "",
      },
      en: {
        name: "Girls Verification",
        description: "Request account verification",
        emoji: "",
      },
    },
    inquiry: {
      ar: {
        name: "استفسار",
        description: "أي سؤال بخصوص السيرفر",
        emoji: "",
      },
      en: {
        name: "Inquiry",
        description: "Ask a question about the server",
        emoji: "",
      },
    },
  },
};

type Store = Record<string, TicketPanelSettings>;

let cache: Store | undefined;
let queue: Promise<void> = Promise.resolve();

function cloneDefaults(): TicketPanelSettings {
  return structuredClone(defaults);
}

function isButtonStyle(
  value: unknown,
): value is TicketPanelButtonStyle {
  return (
    value === "primary" ||
    value === "secondary" ||
    value === "success" ||
    value === "danger"
  );
}

function mergeSettings(
  saved?: Partial<TicketPanelSettings>,
): TicketPanelSettings {
  const base = cloneDefaults();

  if (!saved) return base;

  const services = { ...base.services };

  for (const key of Object.keys(base.services) as TicketServiceKey[]) {
    const savedService = saved.services?.[key];

    if (!savedService) continue;

    services[key] = {
      ar: {
        ...base.services[key].ar,
        ...savedService.ar,
      },
      en: {
        ...base.services[key].en,
        ...savedService.en,
      },
    };
  }

  const mergeLanguage = (
    value?: Partial<TicketPanelLanguageSettings>,
    fallback?: TicketPanelLanguageSettings,
  ): TicketPanelLanguageSettings => {
    const merged = {
      ...fallback!,
      ...value,
    };

    if (!isButtonStyle(merged.languageButtonStyle)) {
      merged.languageButtonStyle = fallback!.languageButtonStyle;
    }

    return merged;
  };

  return {
    color:
      Number.isInteger(saved.color) &&
      saved.color! >= 0 &&
      saved.color! <= 0xffffff
        ? saved.color!
        : base.color,
    ...(typeof saved.panelMessageId === "string"
      ? { panelMessageId: saved.panelMessageId }
      : {}),
    arabic: mergeLanguage(saved.arabic, base.arabic),
    english: mergeLanguage(saved.english, base.english),
    services,
  };
}

async function load(): Promise<Store> {
  if (cache) return cache;

  try {
    const raw = await readFile(DATA_PATH, "utf8");
    const parsed: unknown = JSON.parse(raw);

    if (
      !parsed ||
      typeof parsed !== "object" ||
      Array.isArray(parsed)
    ) {
      throw new Error("Invalid ticket panel settings file.");
    }

    cache = {};

    for (const [guildId, value] of Object.entries(parsed)) {
      if (value && typeof value === "object") {
        cache[guildId] = mergeSettings(
          value as Partial<TicketPanelSettings>,
        );
      }
    }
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
  await writeFile(
    DATA_PATH,
    JSON.stringify(store, null, 2),
    "utf8",
  );
}

export async function getTicketPanelSettings(
  guildId: string,
): Promise<TicketPanelSettings> {
  const store = await load();
  return mergeSettings(store[guildId]);
}

export async function updateTicketPanelSettings(
  guildId: string,
  updates: TicketPanelSettingsUpdate,
): Promise<TicketPanelSettings> {
  let result!: TicketPanelSettings;

  const operation = queue.then(async () => {
    const store = await load();
    const current = await getTicketPanelSettings(guildId);

    const services = { ...current.services };

    if (updates.services) {
      for (const key of Object.keys(
        updates.services,
      ) as TicketServiceKey[]) {
        const serviceUpdate = updates.services[key];

        if (!serviceUpdate) continue;

        services[key] = {
          ar: {
            ...services[key].ar,
            ...serviceUpdate.ar,
          },
          en: {
            ...services[key].en,
            ...serviceUpdate.en,
          },
        };
      }
    }

    result = mergeSettings({
      color: updates.color ?? current.color,
      panelMessageId:
        updates.panelMessageId ?? current.panelMessageId,
      arabic: { ...current.arabic, ...updates.arabic },
      english: { ...current.english, ...updates.english },
      services,
    });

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
