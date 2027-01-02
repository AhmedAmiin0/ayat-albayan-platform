import type { ScreenCover } from '@ab/mobile-kit';
import type { StaffMeetingLink } from '@ab/shared';

export interface TeacherJoinLinkView {
  /** The link as it was sent. */
  url: string;
  /** The reader's landing. */
  home: string;
  goHome: () => void;
  /** `gone`: another screen of the app was above this one and used it up. */
  cover: ScreenCover;
  /** null when the segment cannot be a teacher join token. */
  token: string | null;
  /** The meeting a staff member's meeting link names; null for a lesson's link. */
  meeting: StaffMeetingLink | null;
}
