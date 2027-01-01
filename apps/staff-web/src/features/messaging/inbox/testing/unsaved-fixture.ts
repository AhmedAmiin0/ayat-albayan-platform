import type { ThreadView } from '@ab/shared';
import { THREAD_LEAD_ID } from './inbox-fixture';

/** Patches a chat row to one the academy started: nobody is behind its number yet (R-LEAD-01). */
export const UNSAVED = {
  display_name: null,
  last_direction: 'outbound',
  last_inbound_at: null,
  lead_id: null,
  lead_name: null,
  lead_status: null,
  lead_source: null,
  session_open: false,
} as const satisfies Partial<ThreadView>;

/** The same row once its number is saved: a new lead with no name yet. */
export const SAVED = {
  ...UNSAVED,
  lead_id: THREAD_LEAD_ID,
  lead_status: 'new',
  lead_source: 'whatsapp_direct',
} as const satisfies Partial<ThreadView>;
