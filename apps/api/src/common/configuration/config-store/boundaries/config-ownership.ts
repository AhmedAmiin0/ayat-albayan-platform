import { isOwnedSettingKey, OWNED_SETTING_KEYS, type SettingOwner } from '@ab/settings';
import { can } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import { configDef, seedEntryOf } from '@/common/configuration/config-store/store/config-defs';
import { isAdmin } from '@/common/auth/roles';

// Who owns a key is decided IN CODE (docs/26 §2a, §9 #6): OWNED_SETTING_KEYS and the registry's
// `ownedBy` / `patch: false`, never a DB column.

/** The module that owns `key`, or null for a generic settings-values key. */
export function ownerOf(key: string): SettingOwner | null {
  if (isOwnedSettingKey(key)) return OWNED_SETTING_KEYS[key];
  return seedEntryOf(key)?.ownedBy ?? null;
}

/** May PATCH /config/entries write it? Never an owned key or a `patch: false` entry. */
export function isModuleOwned(key: string): boolean {
  return ownerOf(key) !== null || configDef(key)?.patch === false;
}

/**
 * The extra check, beyond settings.write, to edit an owned key's description: the owning module's
 * permission. Exhaustive: a new SettingOwner fails to compile until it is given one.
 */
export const OWNER_MAY_DESCRIBE: Readonly<Record<SettingOwner, (user: AuthUser) => boolean>> = {
  messages_gate: (user) => can(user, 'settings.write'),
  communications: (user) => can(user, 'numbers.manage'),
  google_sync: isAdmin,
  notifications: (user) => can(user, 'notifications.manage'),
  teacher_chat: (user) => can(user, 'settings.write'),
  crm_sections: (user) => can(user, 'settings.write'),
  hr_settings: (user) => can(user, 'settings.write'),
  // The row's last writer is the person the page names as having changed the rule.
  gender_rule: () => false,
};

/** settings.write is checked by the route; this adds the owner's permission for an owned key. */
export function mayDescribe(user: AuthUser, key: string): boolean {
  const owner = ownerOf(key);
  return owner === null || OWNER_MAY_DESCRIBE[owner](user);
}

/** Owners whose rows not every reader of the entries gets (docs/26 §2f). */
const OWNER_MAY_VIEW: Partial<Record<SettingOwner, (user: AuthUser) => boolean>> = {
  google_sync: isAdmin,
  // Read on its own route only: an app from before this owner refuses the whole answer over it.
  gender_rule: () => false,
};

export function mayView(user: AuthUser, key: string): boolean {
  const owner = ownerOf(key);
  return owner === null || (OWNER_MAY_VIEW[owner]?.(user) ?? true);
}
