import type { MessageView } from '@ab/shared';

/** The rating request of one chat, held for the whole visit while its sheet opens and closes. */
export interface RatingSend {
  pending: boolean;
  /** The row of this chat's finished attempt, if any. */
  row: MessageView | undefined;
  error: Error | null;
  send: () => void;
  /** Clears the last result before a new confirm. */
  reset: () => void;
}
