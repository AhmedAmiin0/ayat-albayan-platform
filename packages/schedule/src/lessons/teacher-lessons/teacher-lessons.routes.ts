import { defineRoute } from '@ab/core';
import { z } from 'zod';
import { attendConfirmSchema, teacherCancelSchema } from '../../schemas';
import { lessonWindowQuerySchema } from '../lesson-lists';
import { rejectDecisionSchema } from '../lesson-proposals';
import { lessonViewListSchema, lessonViewSchema } from '../lesson-view';
import { teacherRescheduleSchema } from './teacher-move.schemas';

const byId = z.object({ id: z.uuid() });
const own = { permissions: ['self.teacher'], tags: ['teachers'] } as const;

/**
 * A teacher's own lessons (R-SCH-08, docs/46 C3, C4), never the admin's /lessons/:id/cancel;
 * the API answers 403 for another teacher's lesson.
 */
export const teacherLessonRoutes = {
  /**
   * Every status, by starts_at in [from, to); a teacherId in the query is ignored; 400
   * range_too_large past 62 days.
   */
  lessons: defineRoute({
    method: 'GET',
    path: '/teachers/me/lessons',
    query: lessonWindowQuerySchema,
    response: lessonViewListSchema,
    ...own,
  }),
  /** One lesson before its start; 409 lesson_started or invalid_transition. */
  cancel: defineRoute({
    method: 'POST',
    path: '/teachers/me/lessons/:id/cancel',
    params: byId,
    body: teacherCancelSchema,
    response: lessonViewSchema,
    ...own,
  }),
  /**
   * One lesson to a new time before its start; the moved lesson. 409 lesson_started,
   * invalid_transition, conflict (never overridden); 400 date_in_past.
   */
  reschedule: defineRoute({
    method: 'POST',
    path: '/teachers/me/lessons/:id/reschedule',
    params: byId,
    body: teacherRescheduleSchema,
    response: lessonViewSchema,
    ...own,
  }),
  /** Her answer to a family request on her own lesson: the moved lesson; 409 conflict as above. */
  acceptRequest: defineRoute({
    method: 'POST',
    path: '/teachers/me/requests/:id/accept',
    params: byId,
    response: lessonViewSchema,
    ...own,
  }),
  /** The unchanged lesson; the optional note reaches the family. */
  declineRequest: defineRoute({
    method: 'POST',
    path: '/teachers/me/requests/:id/decline',
    params: byId,
    body: rejectDecisionSchema,
    response: lessonViewSchema,
    ...own,
  }),
  /**
   * Never changes the status; a repeat leaves it as it was; 409 lesson_started, lesson_closed,
   * lesson_moved (no longer at the body's expectedStartsAt).
   */
  confirm: defineRoute({
    method: 'POST',
    path: '/teachers/me/lessons/:id/confirm-attendance',
    params: byId,
    body: attendConfirmSchema,
    response: lessonViewSchema,
    ...own,
  }),
};
