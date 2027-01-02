import type { Json, Tables, TablesUpdate } from '@ab/db';
import type { MessageStatus } from '@ab/catalog';

/** Who a phone is. Each is matched by phone_e164 (unique on all three tables). */
export interface Contact {
  guardian: { id: string; name: string } | null;
  teacher: { id: string; name: string } | null;
  lead: { id: string; name: string | null; follow_up_stage: number } | null;
}

/** The outbound row a status or a reply refers to (by Meta's wamid). */
export interface OutboundRow {
  id: string;
  status: MessageStatus;
  phone_e164: string;
  lesson_id: string | null;
  template_key: string | null;
  body: string | null;
  sent_at: string | null;
  delivered_at: string | null;
  read_at: string | null;
  /** The sender's tries; 0 = never sent by us (a message sent outside the app, or imported history). */
  attempts: number;
  /** A failed send is retried only before it (status-retry.ts); null = no expiry. */
  expires_at: string | null;
  guardians: { name: string } | null;
  leads: { name: string | null } | null;
  /** Who wrote it and where it left: a window refusal holds only a staff chat text. */
  line: Tables<'messages'>['line'];
  /** What queued it (with created_by null: which job); a renewal's failure is its job's affair. */
  dedup_key: string | null;
  created_by: string | null;
  sent_by_teacher_id: string | null;
  interactive_payload: Json | null;
}

export interface StatusMove {
  id: string;
  /** Compare-and-set: only when the row still has this status. */
  from: MessageStatus;
  patch: TablesUpdate<'messages'>;
}

/** The lesson message a typed reply may answer: to this phone, after `since`, up to `until`. */
export interface ReplyWindow {
  phone: string;
  since: Date;
  until: Date;
}
