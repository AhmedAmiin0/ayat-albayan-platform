import type { CrmInboxRow } from '../contracts';
import type { ThreadLastLine } from './last-line.types';

/** A gated list row's last message as the chats list reads it; an older server's row is inbound. */
export const crmLastLine = (row: CrmInboxRow): ThreadLastLine => ({
  last_body: row.last_preview,
  last_direction: row.last_direction ?? 'inbound',
  last_media_mime: row.last_media_mime ?? null,
  last_template_key: row.last_template_key ?? null,
  last_note: row.last_note ?? null,
  last_unsupported: row.last_unsupported ?? false,
});
