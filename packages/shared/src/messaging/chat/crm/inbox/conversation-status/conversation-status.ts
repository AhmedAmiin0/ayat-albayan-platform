import { conversationStatusSchema, type ConversationStatus } from '@ab/catalog';
import { z } from 'zod';
import { conversationStatusEventKindSchema } from './conversation-status.schemas';
import type { ConversationStatusEvent, ConversationStatusStep } from './conversation-status.types';

// docs/77-crm-inbox-plan Task 3: null = refused. The messages trigger (migrations
// 20261227000110 and 20261229000140) mirrors the five message rows exactly.
const STATUS_TABLE = z
  .record(
    conversationStatusEventKindSchema,
    z.record(conversationStatusSchema, conversationStatusSchema.nullable()),
  )
  .readonly()
  .decode({
    inbound: { open: 'pending', pending: 'pending', snoozed: 'pending', closed: 'pending' },
    outbound: { open: 'open', pending: 'open', snoozed: 'snoozed', closed: 'closed' },
    automated: { open: 'open', pending: 'pending', snoozed: 'snoozed', closed: 'closed' },
    backdated: { open: 'open', pending: 'pending', snoozed: 'snoozed', closed: 'closed' },
    first_message: { open: 'open', pending: 'pending', snoozed: 'snoozed', closed: 'open' },
    close: { open: 'closed', pending: 'closed', snoozed: 'closed', closed: null },
    snooze: { open: 'snoozed', pending: 'snoozed', snoozed: null, closed: null },
    reopen: { open: null, pending: null, snoozed: 'open', closed: 'open' },
    wake: { open: null, pending: null, snoozed: 'open', closed: null },
  });

const REFUSED: ConversationStatusStep = { ok: false, code: 'status_change_refused' };

/** A snooze must end after the server's «now»; an unreadable time never does. */
const endsTooSoon = (event: ConversationStatusEvent): boolean =>
  event.kind === 'snooze' && !(Date.parse(event.until) > Date.parse(event.server_now));

export function nextStatus(
  from: ConversationStatus,
  event: ConversationStatusEvent,
): ConversationStatusStep {
  const to = endsTooSoon(event) ? null : STATUS_TABLE[event.kind][from];
  return to === null ? REFUSED : { ok: true, status: to };
}
