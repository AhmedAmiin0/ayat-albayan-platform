import type { ConversationStatus } from '@ab/catalog';
import type { ConversationStatusEventKind } from './conversation-status.schemas';

/** A snooze carries its end and the server's «now»: only a future end is accepted. */
export type ConversationStatusEvent =
  | { kind: Exclude<ConversationStatusEventKind, 'snooze'> }
  | { kind: 'snooze'; until: string; server_now: string };

export type ConversationStatusStep =
  | { ok: true; status: ConversationStatus }
  | { ok: false; code: 'status_change_refused' };
