import type { EventKind } from '@ab/shared';
import { z } from 'zod';
import { staffKeys as keys } from './staff.keys';

const KINDS = [
  'staff_member.changed',
  'staff_paper.changed',
] as const satisfies readonly EventKind[];
const eventSchema = z.object({ kind: z.enum(KINDS) });
type Kind = z.infer<typeof eventSchema>['kind'];
type Keys = (readonly unknown[])[];

/** THE map from a staff event to the reads it makes stale (rule 20); the writes use it too. */
export const STAFF_EVENT_KEYS: Readonly<Record<Kind, () => Keys>> = {
  'staff_member.changed': () => [keys.people(), keys.departments(), keys.me()],
  'staff_paper.changed': () => [keys.people(), keys.me()],
};

/** An unknown or malformed event refreshes nothing. */
export function staffStaleKeys(payload: unknown): Keys {
  const event = eventSchema.safeParse(payload);
  return event.success ? STAFF_EVENT_KEYS[event.data.kind]() : [];
}
