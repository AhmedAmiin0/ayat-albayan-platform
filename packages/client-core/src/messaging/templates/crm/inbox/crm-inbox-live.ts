import type { EventKind } from '@ab/shared';
import { z } from 'zod';
import { crmInboxKeys } from './crm-inbox.keys';

/**
 * Sent on the staff inbox topic (INBOX_LIVE_TOPIC) by every inbox write with its domain event
 * (crm_inbox_tell, migration 20261223000140): `{ kind, payload }`, ids only.
 */
export const CRM_INBOX_LIVE_EVENT = 'crm_inbox_changed';

const CRM_INBOX_EVENT_KINDS = [
  'conversation.assigned',
  'conversation.status_changed',
  'conversation.note_added',
] as const satisfies readonly EventKind[];
const crmInboxEventKindSchema = z.enum(CRM_INBOX_EVENT_KINDS);
type CrmInboxEventKind = z.infer<typeof crmInboxEventKindSchema>;

const liveSchema = z.object({
  kind: crmInboxEventKindSchema,
  payload: z.looseObject({ conversation_id: z.uuid() }),
});

type Keys = (readonly unknown[])[];

/**
 * THE map from an inbox event to the reads it makes stale (rule 20): an owner or status change
 * moves the chat between tabs and counts, a note only adds to that chat's notes. Previews refresh
 * with every event (their root), since they show the same chats.
 */
const EVENT_KEYS: Readonly<Record<CrmInboxEventKind, (id: string) => Keys>> = {
  'conversation.assigned': (id) => [
    crmInboxKeys.lists(),
    crmInboxKeys.team(),
    crmInboxKeys.chat(id),
  ],
  'conversation.status_changed': (id) => [
    crmInboxKeys.lists(),
    crmInboxKeys.team(),
    crmInboxKeys.chat(id),
  ],
  'conversation.note_added': (id) => [crmInboxKeys.notes(id)],
};

/** The query keys an event payload makes stale; a malformed payload refreshes nothing. */
export function crmInboxStaleKeys(payload: unknown): Keys {
  const event = liveSchema.safeParse(payload);
  if (!event.success) return [];
  const { kind, payload: body } = event.data;
  return [...EVENT_KEYS[kind](body.conversation_id), crmInboxKeys.previews()];
}
