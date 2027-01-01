import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { grownAnswer } from '@ab/testing/grown-answer';
import {
  channelLessonWindowSchema,
  channelRunningLessonSchema,
  teacherRunningLessonsSchema,
} from '../channel-lesson.schemas';

// The three answers as staff and family app builds with the closed schemas read them.
const at = z.iso.datetime({ offset: true });
const running = z.strictObject({
  lesson_id: z.uuid(),
  started_at: at,
  ends_at: at,
  inside: z.boolean(),
});
const INSTALLED = {
  window: z.strictObject({
    next: z
      .strictObject({
        lesson_id: z.uuid(),
        starts_at: at,
        ends_at: at,
        opens_at: at,
        closes_at: at,
        state: z.enum(['early', 'open', 'closed']),
      })
      .nullable(),
    server_now: at,
  }),
  running: z.strictObject({ running: running.nullable(), server_now: at }),
  all: z.strictObject({
    items: z.array(running.extend({ student_id: z.uuid() })),
    server_now: at,
  }),
};

const ID = 'a1111111-1111-4111-8111-111111111111';
const server_now = '2026-12-18T10:05:00.000Z';
const ends_at = '2026-12-18T10:30:00.000Z';
const lesson = { lesson_id: ID, started_at: '2026-12-18T10:01:00.000Z', ends_at, inside: false };
const next = {
  lesson_id: ID,
  starts_at: '2026-12-18T10:00:00.000Z',
  ends_at,
  opens_at: '2026-12-18T09:45:00.000Z',
  closes_at: ends_at,
  state: 'open',
};

describe.each([
  {
    of: 'the next window',
    schema: channelLessonWindowSchema,
    installed: INSTALLED.window,
    answer: { next, server_now },
  },
  {
    of: 'the running lesson',
    schema: channelRunningLessonSchema,
    installed: INSTALLED.running,
    answer: { running: lesson, server_now },
  },
  {
    of: 'the running lessons of a teacher',
    schema: teacherRunningLessonsSchema,
    installed: INSTALLED.all,
    answer: { items: [{ ...lesson, student_id: ID }], server_now },
  },
])('$of between an api and an app of different age', ({ schema, installed, answer }) => {
  it('an installed app reads what the api sends today', () => {
    expect(installed.parse(schema.parse(answer))).toEqual(answer);
  });

  it('reads an answer that has grown', () => {
    expect(schema.parse(grownAnswer(answer))).toEqual(answer);
  });
});
