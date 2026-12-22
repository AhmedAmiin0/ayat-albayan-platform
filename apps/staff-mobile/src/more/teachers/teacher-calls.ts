import { teacherCalls } from '@ab/client-core';
import { queryOptions } from '@tanstack/react-query';
import { call, pathKey } from '@ab/mobile-kit';

/** The admin teacher routes (R-TCH-01) on the staff app's api client. */
export const teachers = teacherCalls(call);

/** GET /teachers/:id: the teacher page and the lesson sheet's chat share one cache. */
export const teacherQuery = (id: string) =>
  queryOptions({ queryKey: pathKey(`/teachers/${id}`), queryFn: () => teachers.get(id) });
