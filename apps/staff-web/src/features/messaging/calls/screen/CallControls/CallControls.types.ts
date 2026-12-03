import type { CallSession } from '@ab/client-core';

export interface CallControlsProps {
  session: CallSession;
  onToggleMute: () => void;
  onHangup: () => void;
}
