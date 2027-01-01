import type { ThreadView } from '@ab/shared';
import { thread, uid } from '@/inbox/shared/thread-fixtures';

/** A chat the academy started: only its own message, and nobody behind the number yet. */
export const unsaved: ThreadView = {
  ...thread,
  display_name: null,
  last_inbound_at: null,
  lead_id: null,
  lead_name: null,
  lead_status: null,
  lead_source: null,
  session_open: false,
};

/** The same chat once its number is saved: a new lead with no name yet. */
export const saved: ThreadView = {
  ...unsaved,
  lead_id: uid('a1'),
  lead_status: 'new',
  lead_source: 'whatsapp_direct',
};
