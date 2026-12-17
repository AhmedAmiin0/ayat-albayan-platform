export interface TeacherJoinLinkView {
  /** The link as it was sent. */
  url: string;
  goHome: () => void;
  /** null when the segment cannot be a teacher join token. */
  token: string | null;
}
