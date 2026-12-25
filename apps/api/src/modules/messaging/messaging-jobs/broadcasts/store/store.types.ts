import type { Json, Tables } from '@ab/db';

/** The columns of crm_broadcasts the API reads (BROADCAST_COLUMNS). */
export type BroadcastRecord = Pick<
  Tables<'crm_broadcasts'>,
  | 'id'
  | 'name'
  | 'state'
  | 'wait_reason'
  | 'held_reason'
  | 'sender_key'
  | 'template_key'
  | 'params'
  | 'audience'
  | 'starts_at'
  | 'started_at'
  | 'finished_at'
  | 'per_minute'
  | 'day_cap'
  | 'people_total'
  | 'left_out'
  | 'tests_sent'
  | 'last_test_at'
  | 'copy_of'
  | 'version'
  | 'created_at'
>;

/** One page of campaigns: keyset on (created_at desc, id desc). */
export interface BroadcastPageInput {
  state: string | null;
  after: { at: string; id: string } | null;
  limit: number;
}

/** The fields a draft PATCH may change, as stored. */
export type BroadcastDraftWrite = Partial<
  Pick<
    Tables<'crm_broadcasts'>,
    'name' | 'sender_key' | 'template_key' | 'params' | 'audience' | 'per_minute' | 'day_cap'
  >
>;

/** A person of a campaign with the row it was queued as, for tagging by outcome. */
export interface BroadcastPersonFacts {
  contact_id: string;
  state: string;
  message: { status: string; error_code: string | null; attempts: number } | null;
}

/** An approved marketing template of the chat line with the numbers it is approved on. */
export interface BroadcastTemplateRecord {
  key: string;
  meta_name: string;
  body_ar: string;
  params: unknown;
  number_ids: string[];
}

/** crm_broadcast_move's arguments (migration 20270102000130). */
export interface BroadcastMoveArgs {
  id: string;
  actor: string | null;
  from: string;
  to: string;
  version: number;
  seen: Json;
}
