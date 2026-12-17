import { defineRoute, id } from '@ab/core';
import { z } from 'zod';
import {
  channelLessonWindowSchema,
  channelRunningLessonSchema,
  teacherRunningLessonsSchema,
} from './channel-lesson.schemas';

const byStudent = z.object({ id: id() });
const tags = ['student-channels'] as const;
const teacher = { method: 'GET', permissions: ['self.teacher'], tags } as const;
const portal = { method: 'GET', permissions: ['self.portal'], tags } as const;
const TEACHER_CHAT = '/teachers/me/channels/:id';
const PORTAL_CHAT = '/portal/students/:id/channel';

/**
 * A chat's lesson state, behind the same access check as its messages: the teacher of the
 * student, the student's family. The call button reads the window; the banner the running lesson.
 */
export const channelLessonRoutes = {
  teacherWindow: defineRoute({
    ...teacher,
    path: `${TEACHER_CHAT}/lesson-window`,
    params: byStudent,
    response: channelLessonWindowSchema,
  }),
  portalWindow: defineRoute({
    ...portal,
    path: `${PORTAL_CHAT}/lesson-window`,
    params: byStudent,
    response: channelLessonWindowSchema,
  }),
  teacherRunning: defineRoute({
    ...teacher,
    path: `${TEACHER_CHAT}/running-lesson`,
    params: byStudent,
    response: channelRunningLessonSchema,
  }),
  portalRunning: defineRoute({
    ...portal,
    path: `${PORTAL_CHAT}/running-lesson`,
    params: byStudent,
    response: channelRunningLessonSchema,
  }),
  teacherRunningAll: defineRoute({
    ...teacher,
    path: '/teachers/me/running-lessons',
    response: teacherRunningLessonsSchema,
  }),
};
