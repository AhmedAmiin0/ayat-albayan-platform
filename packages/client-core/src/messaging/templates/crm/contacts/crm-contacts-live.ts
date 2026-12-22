import type { EventKind } from '@ab/shared';
import { z } from 'zod';
import { crmContactsKeys as keys } from './crm-contacts.keys';

/**
 * Sent on the staff inbox topic by every contacts write with its domain event
 * (crm_contacts_tell, migration 20261229000120): `{ kind, payload }`, ids only.
 */
export const CRM_CONTACTS_LIVE_EVENT = 'crm_contacts_changed';

/** Handed to the crm target each time the live channel joins: events may have been missed. */
export const CRM_LIVE_JOINED = { kind: 'live.joined' } as const;
const joinedSchema = z.object({ kind: z.literal(CRM_LIVE_JOINED.kind) });

const KINDS = [
  'contact.updated',
  'contact.tag_added',
  'contact.tag_removed',
  'contact.merged',
  'contact.import_finished',
  'conversation.assigned',
  'conversation.status_changed',
  'conversation.note_added',
] as const satisfies readonly EventKind[];
const kindSchema = z.enum(KINDS);
type Kind = z.infer<typeof kindSchema>;

const liveSchema = z.object({
  kind: kindSchema,
  payload: z.looseObject({
    contact_id: z.uuid().optional(),
    merged_id: z.uuid().optional(),
    import_id: z.uuid().optional(),
  }),
});
type Payload = z.infer<typeof liveSchema>['payload'];
type Keys = (readonly unknown[])[];

const people = (): Keys => [keys.lists(), keys.counts()];
const one = (id: string | undefined): Keys => (id === undefined ? [] : [keys.one(id)]);

/**
 * THE map from an event to the contacts reads it makes stale (rule 20). A chat's new owner is the
 * contact's owner, so conversation.assigned (on the inbox's own event name) repaints the lists;
 * the inbox events name a chat, not a contact, so they refresh every contact page.
 */
const EVENT_KEYS: Readonly<Record<Kind, (p: Payload) => Keys>> = {
  'contact.updated': (p) => [...people(), ...one(p.contact_id)],
  'contact.tag_added': (p) => [...people(), ...one(p.contact_id), keys.tags()],
  'contact.tag_removed': (p) => [...people(), ...one(p.contact_id), keys.tags()],
  'contact.merged': (p) => [...people(), ...one(p.contact_id), ...one(p.merged_id)],
  'contact.import_finished': (p) => [
    ...people(),
    keys.tags(),
    ...(p.import_id === undefined ? [] : [keys.import(p.import_id)]),
  ],
  'conversation.assigned': () => [...people(), keys.details()],
  'conversation.status_changed': () => [keys.details()],
  'conversation.note_added': () => [keys.details()],
};

/** The live channel joined (again): a one-off refresh, not part of an event burst. */
export const crmLiveJoined = (payload: unknown): boolean => joinedSchema.safeParse(payload).success;

/** The contacts keys an event payload makes stale; a malformed payload refreshes nothing. */
export function crmContactsStaleKeys(payload: unknown): Keys {
  if (crmLiveJoined(payload)) return [keys.all()];
  const event = liveSchema.safeParse(payload);
  return event.success ? EVENT_KEYS[event.data.kind](event.data.payload) : [];
}
