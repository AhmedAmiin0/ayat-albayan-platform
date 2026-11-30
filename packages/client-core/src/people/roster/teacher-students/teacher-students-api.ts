import { teacherStudentRoutes, type TeacherStudentKind, type TeacherStudentView } from '@ab/shared';
import type { Call } from '../../../core/http';

/** GET /teachers/me/students?kind= on one api client; the answer is parsed strictly. */
export function myStudentsCall(
  call: Call,
): (kind: TeacherStudentKind) => Promise<TeacherStudentView[]> {
  return (kind) => call({ route: teacherStudentRoutes.mine, query: { kind } });
}
