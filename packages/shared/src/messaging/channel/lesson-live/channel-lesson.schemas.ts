import { id, instant } from '@ab/core';
import { joinStateSchema } from '@ab/schedule';
import { z } from 'zod';

// A chat's lesson state (docs/72 Part 7 items 3 and 4): the next lesson's call window and the
// lesson running now. Ids and instants only; the server's clock decides, the client formats.

export const lessonWindowViewSchema = z.strictObject({
  lesson_id: id(),
  starts_at: instant,
  ends_at: instant,
  opens_at: instant,
  closes_at: instant,
  state: joinStateSchema,
});
export type LessonWindowView = z.infer<typeof lessonWindowViewSchema>;

/** The lesson whose window is open now, else the next one to open; null when none is ahead. */
export const channelLessonWindowSchema = z.strictObject({
  next: lessonWindowViewSchema.nullable(),
  server_now: instant,
});
export type ChannelLessonWindow = z.infer<typeof channelLessonWindowSchema>;

/** `inside`: the viewer's side is in the room now («عودة إلى الحلقة» rather than «انضم»). */
export const runningLessonSchema = z.strictObject({
  lesson_id: id(),
  started_at: instant,
  ends_at: instant,
  inside: z.boolean(),
});
export type RunningLesson = z.infer<typeof runningLessonSchema>;

export const channelRunningLessonSchema = z.strictObject({
  running: runningLessonSchema.nullable(),
  server_now: instant,
});
export type ChannelRunningLesson = z.infer<typeof channelRunningLessonSchema>;

/** The teacher's chat list pill and top bar: every running lesson of their students. */
export const teacherRunningLessonSchema = runningLessonSchema.extend({ student_id: id() });
export type TeacherRunningLesson = z.infer<typeof teacherRunningLessonSchema>;

export const teacherRunningLessonsSchema = z.strictObject({
  items: z.array(teacherRunningLessonSchema),
  server_now: instant,
});
export type TeacherRunningLessons = z.infer<typeof teacherRunningLessonsSchema>;
