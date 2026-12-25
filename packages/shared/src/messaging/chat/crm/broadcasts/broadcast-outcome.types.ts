import type { MessageStatus } from '@ab/catalog';
import type { PeopleState } from './broadcast-words.schemas';

/** A campaign person and the message row it was queued as, if any. */
export interface BroadcastOutcomeInput {
  state: PeopleState;
  message: { status: MessageStatus; error_code: string | null; attempts: number } | null;
}
