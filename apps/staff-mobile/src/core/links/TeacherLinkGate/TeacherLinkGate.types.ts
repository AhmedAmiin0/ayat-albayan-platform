import type { GateStatus } from '@ab/mobile-kit';
import type { ReactNode } from 'react';

export interface TeacherLinkGateProps {
  /** The https link as it was sent, for the invalid-link screen's browser tab. */
  url: string;
  /** The teacher's screen for the link. */
  children: ReactNode;
}

export interface TeacherLinkGateView {
  gate: GateStatus;
  goHome: () => void;
}
