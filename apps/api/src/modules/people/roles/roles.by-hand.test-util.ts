import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Permission } from '@ab/catalog';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

/** Added by hand in production, not by migration; the sales matrix holds them for restore. */
const PEOPLE_EDIT: Permission[] = ['people.edit', 'students.attach_guardian', 'people.switch_role'];
/** Admin only, no migration (allGrantable). */
const REFUND: Permission[] = ['subscriptions.refund'];

export const GRANTED_BY_HAND: Record<'admin' | 'teacher' | 'assistant' | 'sales', Permission[]> = {
  admin: [...PEOPLE_EDIT, ...REFUND],
  teacher: [],
  assistant: [],
  sales: PEOPLE_EDIT,
};

const BY_ROLE: Record<string, readonly Permission[] | undefined> = GRANTED_BY_HAND;

/** The keys granted by hand for a system role (none for any other key). */
export const byHand = (role: string): readonly Permission[] => BY_ROLE[role] ?? [];

// Keys inserted for several roles at once: cross join (values ('<key>'), …) … r.key in (…).
const CROSS = readFileSync(
  join(MIGRATIONS_DIR, '20261218000200_meeting_permission_keys.sql'),
  'utf8',
);

/** The keys a cross-join seed grants this system role (the teacher meeting keys). */
export function crossJoined(role: string): string[] {
  const roles = /r\.key in \(([^)]*)\)/.exec(CROSS)?.[1] ?? '';
  if (!roles.includes(`'${role}'`)) return [];
  const values = /cross join \(values ([^;]*?)\)\s+as k/.exec(CROSS)?.[1] ?? '';
  return [...values.matchAll(/'([a-z_.]+)'/g)].map((m) => m[1] ?? '');
}
