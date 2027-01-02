import type { StaffMeetingLink } from '@ab/shared';

export interface TeacherJoinLinkView {
  /** The link as it was sent. */
  url: string;
  goHome: () => void;
  /** False while it leaves: another screen of the app used it up, or a room runs beneath it. */
  shown: boolean;
  /** null when the segment cannot be a teacher join token. */
  token: string | null;
  /** The meeting a staff member's meeting link names; null for a lesson's link. */
  meeting: StaffMeetingLink | null;
}
