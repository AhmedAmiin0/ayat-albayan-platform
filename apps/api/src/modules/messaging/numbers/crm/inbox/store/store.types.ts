import type { ConversationChannel, ConversationStatus } from '@ab/catalog';
import type { Database, Tables } from '@ab/db';

type Fns = Database['public']['Functions'];

/** One row of crm_inbox_page (migration 20261227000130): phones for every role. */
export type CrmPageRow = Fns['crm_inbox_page']['Returns'][number];
export type CrmTeamRow = Fns['crm_inbox_team']['Returns'][number];
export type CrmQueueRow = Fns['crm_inbox_queue']['Returns'][number];
export type CrmTurnRow = Fns['crm_inbox_turns']['Returns'][number];
/** One chat of the auto-assign queue and its lead's enabled owner (null: by turns). */
export type CrmQueueChat = Fns['crm_inbox_assign_queue']['Returns'][number];

/** A chat's name and last message from v_threads, read with the page (one batched read). */
export type CrmChatRow = Pick<
  Tables<'v_threads'>,
  'display_name' | 'last_body' | 'last_direction' | 'last_media_mime' | 'last_template_key'
> &
  CrmLastMessage;

/** The last message's own row: what tells a deletion, the ad's welcome or Meta's unsupported. */
export interface CrmLastMessage {
  last_payload: unknown;
  last_deleted: boolean;
}

/** crm_inbox_page's filters; `after` is the keyset of the previous page's last row. */
export interface CrmPageAsk {
  viewer: string;
  tab: 'mine' | 'unassigned' | 'all';
  status: ConversationStatus | null;
  assignee: string | null;
  channel: ConversationChannel | null;
  asRole: string | null;
  hide: readonly string[];
  after: { at: string; phone: string } | null;
  limit: number;
}

export interface CrmConversation {
  id: string;
  channel: ConversationChannel;
  external_id: string;
  status: ConversationStatus;
  assignee_id: string | null;
  snoozed_until: string | null;
}

export interface CrmStatusWrite {
  id: string;
  from: ConversationStatus;
  to: ConversationStatus;
  until: string | null;
}

export interface CrmNoteRow {
  id: string;
  conversation_id: string;
  author_id: string;
  body: string;
  mentions: string[];
  created_at: string;
  edited_at: string | null;
}

export interface CrmNoteWrite {
  conversationId: string;
  authorId: string;
  body: string;
  mentions: readonly string[];
}

/** One auto-assign claim: the chat and the person whose turn it is. */
export interface CrmClaimPair {
  conversation_id: string;
  profile_id: string;
}
