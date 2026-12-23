
import type { BotCommand } from "../types/command.js";

import { pingCommand } from "./ping.js";
import { setupCommand } from "./setup.ts";
import { setupLogSystemCommand } from "./setup-log-system.ts";
import { setupTicketsCommand } from "./setup-tickets.ts";
import { setupAutoRoleCommand } from "./setup-autorole.ts";
import { permissionsCommand } from "./permissions.ts";
import { embedCommand } from "./embed.js";
import { welcomeCommand } from "./welcome.ts";
import { ticketPanelEditCommand } from "./ticket-panel-edit.ts";

export const commands: BotCommand[] = [
  setupCommand,
  pingCommand,
  setupLogSystemCommand,
  setupTicketsCommand,
  setupAutoRoleCommand,
  permissionsCommand,
  embedCommand,
  welcomeCommand,
  ticketPanelEditCommand,
];
