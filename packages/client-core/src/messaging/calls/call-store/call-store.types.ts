import type { CallSession } from '../call-phase';
import type { NoticeAction } from '../call-platform';

export interface CallStoreState {
  session: CallSession | null;
  notice: string | null;
  noticeAction: NoticeAction | null;
  /** Inbound calls declined here: they stop ringing at once, before the next poll. */
  dismissed: ReadonlySet<string>;
  /** When the session learnt its server id (endedOnServer compares polls with it). */
  idAt: number;
}
