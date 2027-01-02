export interface TeacherReportLinkPageProps {
  token: string;
  /** The student the link opens on. */
  openOn?: string | undefined;
  /** Whose form is open now, in a lesson with several students. */
  onOpen?: ((studentId: string) => void) | undefined;
}
