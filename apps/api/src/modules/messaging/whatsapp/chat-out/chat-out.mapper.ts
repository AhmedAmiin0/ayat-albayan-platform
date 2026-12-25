import type { TablesInsert } from '@ab/db';
import type { ChatContent, QueueChatInput } from './chat-out.schemas';

type ContentColumns = Pick<
  TablesInsert<'messages'>,
  'body' | 'template_key' | 'template_params' | 'interactive_payload'
>;

const NONE = { body: null, template_key: null, template_params: null, interactive_payload: null };

/** A template by its key and values; a text (with its buttons) by its body. */
function columnsOf(content: ChatContent): ContentColumns {
  if (content.kind === 'template') {
    return { ...NONE, template_key: content.key, template_params: content.params };
  }
  const buttons = content.kind === 'buttons' ? { type: 'buttons', buttons: content.buttons } : null;
  return { ...NONE, body: content.body, interactive_payload: buttons };
}

/**
 * The queued row. created_by stays empty: a job's row never counts as «a person answered». The
 * id is chosen here, so a fresh write needs no read back.
 */
export function chatRowOf(
  input: QueueChatInput,
  row: { id: string; phone: string },
): TablesInsert<'messages'> {
  return {
    id: row.id,
    direction: 'outbound',
    status: 'queued',
    phone_e164: row.phone,
    ...columnsOf(input.content),
    line: input.sender.line === 'chat' ? 'chat' : null,
    number_id: input.sender.numberId ?? null,
    dedup_key: input.dedupKey,
    expires_at: input.expiresAt?.toISOString() ?? null,
    send_lane: input.lane,
    origin_kind: input.origin.kind,
    origin_id: input.origin.id,
    created_by: null,
  };
}
