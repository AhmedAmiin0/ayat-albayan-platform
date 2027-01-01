import { defineRoute, id } from '@ab/core';
import { z } from 'zod';
import {
  keepInLeaveSchema,
  keptInLeaveSchema,
  leavesWithLessonsSchema,
  touchedLessonsQuerySchema,
  touchedLessonsSchema,
} from './leaves.schemas';
import { coverListSchema, standInTeachersSchema } from './stand-in.schemas';

const byLesson = z.object({ id: id() });
const access = { permissions: ['lessons.write'], tags: ['lessons'] } as const;

/**
 * Lessons inside a teacher's days off (docs/83 §5). A stand-in and another time are today's
 * reschedule of one lesson, a cancel is today's cancel: there is no route of its own for them.
 * While the part is on, the reschedule answers STAND_IN_ERRORS for a stand-in it refuses (409).
 */
export const standInRoutes = {
  leaves: defineRoute({
    method: 'GET',
    path: '/lessons/in-leave',
    response: leavesWithLessonsSchema,
    ...access,
  }),
  rows: defineRoute({
    method: 'GET',
    path: '/lessons/in-leave/:timeOffId',
    params: z.object({ timeOffId: id() }),
    response: coverListSchema,
    ...access,
  }),
  teachers: defineRoute({
    method: 'GET',
    path: '/lessons/:id/stand-ins',
    params: byLesson,
    response: standInTeachersSchema,
    ...access,
  }),
  keep: defineRoute({
    method: 'POST',
    path: '/lessons/:id/keep-in-leave',
    params: byLesson,
    body: keepInLeaveSchema,
    response: keptInLeaveSchema,
    ...access,
  }),
};

export const touchedLessonsRoute = defineRoute({
  method: 'GET',
  path: '/teachers/:id/time-off/touched',
  params: z.object({ id: id() }),
  query: touchedLessonsQuerySchema,
  response: touchedLessonsSchema,
  permissions: ['availability.read'],
  tags: ['teachers'],
});
