export interface TeacherJoinLinkView {
  /** The link as it was sent. */
  url: string;
  goHome: () => void;
  /** null when the segment cannot be a teacher join token. */
  token: string | null;
  /** The meeting's token of a staff member's meeting link; null for a lesson's link. */
  meeting: string | null;
}
