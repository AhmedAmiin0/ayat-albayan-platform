import { myStudentsCall } from '@ab/client-core';
import type { TeacherStudentKind } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { pathKey, call } from '@ab/mobile-kit';

const myStudents = myStudentsCall(call);

/** GET /teachers/me/students?kind= (R-TCH-03): my subscribed or my trial students, never both. */
export function useMyStudents(kind: TeacherStudentKind) {
  // The kind after the path, never in it: a refresh of /teachers/me/students must reach both.
  const queryKey = [...pathKey('/teachers/me/students'), kind];
  return useQuery({ queryKey, queryFn: () => myStudents(kind) });
}
