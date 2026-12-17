import type { RescheduleState } from '@ab/client-core';

export interface Props {
  state: RescheduleState;
  /** The asked start while a request waits. */
  asked: string | null;
  said: string | null;
  error: string | null;
  busy: boolean;
  onAsk: () => void;
  onWithdraw: () => void;
}
