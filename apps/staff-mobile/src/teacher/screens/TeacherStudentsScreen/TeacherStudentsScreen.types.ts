import type { TeacherStudentKind, TeacherStudentView } from '@ab/shared';

export interface TeacherStudentsScreenState {
  kind: TeacherStudentKind;
  setKind: (kind: TeacherStudentKind) => void;
  /** Current students of the chosen kind; undefined until the first answer. */
  shown: TeacherStudentView[] | undefined;
  loaded: boolean;
  failed: boolean;
  retry: () => void;
  refreshing: boolean;
  onRefresh: () => void;
  /** The viewer's zone: each row's next lesson time. */
  tz: string;
}
