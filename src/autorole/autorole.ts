import {
  type Guild,
  type Role,
  type GuildMember,
} from "discord.js";

import {
  getAutoRoleRoleId,
  setAutoRoleRoleId,
  removeAutoRoleRoleId,
} from "../settings/guild-settings.ts";

const autoRoleMap = new Map<string, string>();

export function setAutoRole(guild: Guild, role: Role): void {
  autoRoleMap.set(guild.id, role.id);

  void setAutoRoleRoleId(guild.id, role.id).catch((error) => {
    console.error(
      `[AutoRole] Could not save the role for guild ${guild.id}:`,
      error,
    );
  });
}

export function removeAutoRole(guild: Guild): void {
  autoRoleMap.delete(guild.id);

  void removeAutoRoleRoleId(guild.id).catch((error) => {
    console.error(
      `[AutoRole] Could not remove the saved role for guild ${guild.id}:`,
      error,
    );
  });
}

export function getAutoRoleId(guild: Guild): string | undefined {
  return autoRoleMap.get(guild.id);
}

async function resolveAutoRoleId(
  guild: Guild,
): Promise<string | null> {
  const cachedRoleId = autoRoleMap.get(guild.id);

  if (cachedRoleId) {
    return cachedRoleId;
  }

  try {
    const savedRoleId = await getAutoRoleRoleId(guild.id);

    if (savedRoleId) {
      autoRoleMap.set(guild.id, savedRoleId);
    }

    return savedRoleId;
  } catch (error) {
    console.error(
      `[AutoRole] Could not load the saved role for guild ${guild.id}:`,
      error,
    );

    return null;
  }
}

export async function giveAutoRole(member: GuildMember): Promise<void> {
  const roleId = await resolveAutoRoleId(member.guild);

  if (!roleId) return;

  const role = member.guild.roles.cache.get(roleId);

  if (!role) {
    console.error(
      `[AutoRole] Saved role ${roleId} was not found in guild ${member.guild.id}.`,
    );
    return;
  }

  const botMember = member.guild.members.me;

  if (!botMember) return;

  if (
    role.id === member.guild.id ||
    role.managed ||
    role.position >= botMember.roles.highest.position
  ) {
    console.error(
      `[AutoRole] Cannot give role "${role.name}" because it cannot be assigned by the bot.`,
    );
    return;
  }

  if (member.user.bot || member.roles.cache.has(role.id)) return;

  try {
    await member.roles.add(role);
  } catch (error) {
    console.error(
      `[AutoRole] Could not give auto role to ${member.user.tag}:`,
      error,
    );
  }
}

/**
 * يعطي الـAuto Role للأعضاء الموجودين حاليًا
 * اللي مش معاهم الرول بالفعل.
 */
export async function giveAutoRoleToExistingMembers(
  guild: Guild,
  role: Role,
) {
  const botMember = guild.members.me;

  if (!botMember) {
    console.error("[AutoRole] Could not find bot member.");
    return null;
  }

  if (
    role.id === guild.id ||
    role.managed ||
    role.position >= botMember.roles.highest.position
  ) {
    console.error(
      `[AutoRole] Cannot give role "${role.name}" because it cannot be assigned by the bot.`,
    );
    return null;
  }

  try {
    const members = await guild.members.fetch();

    let addedCount = 0;
    let skippedCount = 0;
    let failedCount = 0;

    for (const member of members.values()) {
      if (member.user.bot) {
        skippedCount++;
        continue;
      }

      if (member.roles.cache.has(role.id)) {
        skippedCount++;
        continue;
      }

      if (
        member.roles.highest.position >=
        botMember.roles.highest.position
      ) {
        skippedCount++;
        continue;
      }

      try {
        await member.roles.add(role);
        addedCount++;
      } catch (error) {
        failedCount++;

        console.error(
          `[AutoRole] Could not give role "${role.name}" to ${member.user.tag}:`,
          error,
        );
      }
    }

    console.log(
      `[AutoRole] Existing members processed. Added: ${addedCount}, Skipped: ${skippedCount}, Failed: ${failedCount}`,
    );

    return {
      addedCount,
      skippedCount,
      failedCount,
    };
  } catch (error) {
    console.error(
      "[AutoRole] Could not fetch/process existing members:",
      error,
    );

    return null;
  }
}
