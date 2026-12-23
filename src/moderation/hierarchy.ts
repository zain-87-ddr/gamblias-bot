import type { GuildMember } from "discord.js";

/**
 * Checks whether a moderator is allowed to manage another member
 * according to Discord's role hierarchy.
 *
 * The server owner can manage every member except themselves.
 * Other moderators must have a strictly higher top role.
 */
export function canManageMemberByHierarchy(
  moderator: GuildMember,
  target: GuildMember,
): boolean {
  const guild = moderator.guild;

  if (target.guild.id !== guild.id) {
    return false;
  }

  if (target.id === guild.ownerId) {
    return false;
  }

  if (moderator.id === guild.ownerId) {
    return true;
  }

  if (moderator.id === target.id) {
    return false;
  }

  return moderator.roles.highest.comparePositionTo(
    target.roles.highest,
  ) > 0;
}
