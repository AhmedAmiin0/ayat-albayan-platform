import type { CallPhase, CallSession } from '@ab/client-core';
import type { ActiveCallView } from '@ab/shared';

export interface CallActions {
  hangup: () => void;
  toggleMute: () => void;
  toggleSpeaker: () => void;
  minimise: () => void;
}

export interface CallScreenProps {
  session: CallSession;
  row: ActiveCallView | undefined;
  phase: CallPhase;
  actions: CallActions;
}
