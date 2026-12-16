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
  /** For another role's account, so the teacher the link is for can sign in. */
  signOut: () => void;
}
