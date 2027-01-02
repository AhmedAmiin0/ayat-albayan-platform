import type { Href } from 'expo-router';

export interface TeacherReportLinkView {
  /** The link as it was sent. */
  url: string;
  goHome: () => void;
  /**
   * The lesson's report form, on the student the link names (`?student=`) if any; null for an old
   * signed-token link or a malformed one.
   */
  formHref: Href | null;
}
