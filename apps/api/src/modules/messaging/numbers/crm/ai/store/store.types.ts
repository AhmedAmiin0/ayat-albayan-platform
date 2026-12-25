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
