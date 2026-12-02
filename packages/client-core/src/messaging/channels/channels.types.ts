import type { ChannelAudience } from './channels';

/** One student's thread as one writer reads it. */
export interface ChannelRef {
  audience: ChannelAudience;
  studentId: string;
}
