/** A message of the chat as the answers read it (newest first, bounded). */
export interface ChatTextRow {
  id: string;
  direction: 'inbound' | 'outbound';
  body: string | null;
  media_mime: string | null;
  template_key: string | null;
  /** interactive_payload ->> 'type': a reaction, edit or revoke marker, or a button reply. */
  marker: string | null;
  created_at: string;
}

/** One crm_ai_answers row; `text` is null after 90 days or for a hand-over. */
export interface AnswerRow {
  id: string;
  mode: string;
  conversation_id: string | null;
  asked_by: string | null;
  state: string;
  text: string | null;
  sources: string[];
  reason: string | null;
}

export interface AnswerWrite {
  mode: 'try' | 'draft';
  conversationId: string | null;
  forMessageId: string | null;
  askedBy: string;
  requestId: string;
  state: 'shown' | 'handed_over';
  text: string | null;
  sources: readonly string[];
  reason: string | null;
  tokensIn: number;
  tokensOut: number;
}

export interface KnowledgeRow {
  id: string;
  title: string;
  body: string;
  active: boolean;
  position: number;
  version: number;
  updated_at: string;
}

export interface KnowledgeChange {
  title?: string;
  body?: string;
  active?: boolean;
  position?: number;
}

export interface UseRow {
  drafts: number;
  sent: number;
  changed: number;
  refused: number;
  handed_over: number;
  tokens_in: number;
  tokens_out: number;
}
