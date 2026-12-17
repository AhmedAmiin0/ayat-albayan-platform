import type { TeacherChannelRow, TeacherRunningLesson } from '@ab/shared';

export interface TeacherMessagesPageProps {
  /**
   * ?student= (a push opens it); null = the list only on a phone, the first prompt on a wide
   * screen.
   */
  studentId: string | null;
  onPick: (studentId: string | null) => void;
}

export interface TeacherMessagesPageView {
  tz: string;
  rows: TeacherChannelRow[];
  /** The picked student, only while she is still in the list. */
  picked: string | null;
  loading: boolean;
  failed: boolean;
  empty: boolean;
  /** Her running lessons still offered, by student: the rows' live pills. */
  live: ReadonlyMap<string, TeacherRunningLesson>;
}
