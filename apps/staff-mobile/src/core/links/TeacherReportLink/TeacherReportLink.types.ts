export interface TeacherReportLinkView {
  /** The link as it was sent. */
  url: string;
  goHome: () => void;
  /** The lesson whose report form opens; null for an old signed-token link or a malformed one. */
  lessonId: string | null;
  /** The student the link names (`?student=`), if any. */
  studentId: string | undefined;
}
