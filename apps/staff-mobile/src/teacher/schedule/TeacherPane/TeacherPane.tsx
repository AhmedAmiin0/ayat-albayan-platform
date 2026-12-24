import { TEACHER_PANES } from './teacher-panes';
import type { TeacherPaneProps } from './TeacherPane.types';

/** Her period: the day's agenda, the week or the month calendar. */
export function TeacherPane(props: TeacherPaneProps) {
  return TEACHER_PANES[props.s.period](props);
}
