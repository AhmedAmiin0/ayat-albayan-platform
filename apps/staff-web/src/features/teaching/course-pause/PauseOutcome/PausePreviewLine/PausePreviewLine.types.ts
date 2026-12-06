export interface PausePreviewLineProps {
  studentId: string;
  from: string;
  /** Null means until resumed. */
  until: string | null;
}
