import type { ThreadView } from '@ab/shared';

/** What the register dialog reads of a chat (or of a pipeline card): the lead and its names. */
export type RegisterThread = Pick<
  ThreadView,
  'phone_e164' | 'lead_name' | 'display_name' | 'lead_source'
> & { lead_id: string };
