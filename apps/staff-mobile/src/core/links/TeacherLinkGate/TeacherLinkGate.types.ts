import type { GateStatus } from '@ab/mobile-kit';
import type { ReactNode } from 'react';

export interface TeacherLinkGateProps {
  /** The https link as it was sent, for a browser tab. */
  url: string;
  /**
   * The link's web page admits other staff by their own sign-in, as a lesson's classroom does: it
   * opens for them at once. Without it they are told whose link it is.
   */
  staffPage?: boolean;
  /** The teacher's screen for the link. */
  children: ReactNode;
}

export interface TeacherLinkGateView {
  gate: GateStatus;
  /** The link's web page is on its way for a staff member who is no teacher. */
  opening: boolean;
  goHome: () => void;
  /** For another role's account, so the teacher the link is for can sign in. */
  signOut: () => void;
}
