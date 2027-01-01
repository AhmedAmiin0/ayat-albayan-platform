import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import {
  CLOSED,
  EARLY,
  LESSON,
  LESSON_ID,
  LINK_TOKEN,
  linkRow,
  OPEN,
  STUDENT_ID,
} from '@/modules/teaching/classroom/classroom.fakes';
import { classroomApp } from '@/modules/teaching/classroom/test-app';
import { SameHourRepo } from '@/modules/teaching/lesson-links/same-hour';

// Every way into a lesson's room while every part of the module is off (docs/83 §1): the answers
// below are those of the version before the module, read from it with this same table.

const MOVED = { ...LESSON, status: 'rescheduled' };
const LESSONS = { scheduled: LESSON, moved: MOVED };
const HOURS = { early: EARLY, open: OPEN, after: CLOSED };
const answered = z.object({
  role: z.string().optional(),
  room: z.string().optional(),
  code: z.string().optional(),
});
type Who = 'admin' | 'teacher' | 'other' | 'family';

interface Entry {
  who: Who;
  lesson: keyof typeof LESSONS;
  hour: keyof typeof HOURS;
  answer: string;
}

const ANSWERS: readonly Entry[] = [
  { who: 'admin', lesson: 'scheduled', hour: 'early', answer: '200 admin' },
  { who: 'admin', lesson: 'scheduled', hour: 'open', answer: '200 admin' },
  { who: 'admin', lesson: 'scheduled', hour: 'after', answer: '200 admin' },
  { who: 'admin', lesson: 'moved', hour: 'early', answer: '200 admin' },
  { who: 'admin', lesson: 'moved', hour: 'open', answer: '200 admin' },
  { who: 'admin', lesson: 'moved', hour: 'after', answer: '200 admin' },
  { who: 'teacher', lesson: 'scheduled', hour: 'early', answer: '403 outside_lesson_window' },
  { who: 'teacher', lesson: 'scheduled', hour: 'open', answer: '200 teacher' },
  { who: 'teacher', lesson: 'scheduled', hour: 'after', answer: '403 outside_lesson_window' },
  { who: 'teacher', lesson: 'moved', hour: 'early', answer: '403 outside_lesson_window' },
  { who: 'teacher', lesson: 'moved', hour: 'open', answer: '200 teacher' },
  { who: 'teacher', lesson: 'moved', hour: 'after', answer: '403 outside_lesson_window' },
  { who: 'other', lesson: 'scheduled', hour: 'early', answer: '403 forbidden' },
  { who: 'other', lesson: 'scheduled', hour: 'open', answer: '403 forbidden' },
  { who: 'other', lesson: 'scheduled', hour: 'after', answer: '403 forbidden' },
  { who: 'other', lesson: 'moved', hour: 'early', answer: '403 forbidden' },
  { who: 'other', lesson: 'moved', hour: 'open', answer: '403 forbidden' },
  { who: 'other', lesson: 'moved', hour: 'after', answer: '403 forbidden' },
  { who: 'family', lesson: 'scheduled', hour: 'early', answer: '403 outside_lesson_window' },
  { who: 'family', lesson: 'scheduled', hour: 'open', answer: '200 guest' },
  { who: 'family', lesson: 'scheduled', hour: 'after', answer: '403 outside_lesson_window' },
  { who: 'family', lesson: 'moved', hour: 'early', answer: '410 join_closed' },
  { who: 'family', lesson: 'moved', hour: 'open', answer: '410 join_closed' },
  { who: 'family', lesson: 'moved', hour: 'after', answer: '410 join_closed' },
];

describe('the room of a lesson while every part is off', () => {
  let h: Awaited<ReturnType<typeof classroomApp>>;
  beforeAll(async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: OPEN });
    h = await classroomApp();
  });
  afterAll(async () => {
    await h.app.close();
    vi.useRealTimers();
  });
  beforeEach(() => h.reset());

  const url = (who: Who) =>
    who === 'family' ? `/public/join/${LINK_TOKEN}` : `/lessons/${LESSON_ID}/room/join`;

  it.each(ANSWERS)('$who, the lesson $lesson, $hour: $answer', async (way) => {
    const { who, lesson, hour, answer } = way;
    vi.setSystemTime(HOURS[hour]);
    h.queries.lesson.mockResolvedValue(LESSONS[lesson]);
    h.queries.linkByHash.mockResolvedValue(linkRow({ student_id: STUDENT_ID }));
    const next = vi.spyOn(h.app.get(SameHourRepo, { strict: false }), 'next');
    const family = { token: null, body: { name: 'سهيلة' } };
    const asked = who === 'family' ? family : { token: who };
    const res = await h.call({ method: 'POST', url: url(who), ...asked });
    const { role, room, code } = answered.parse(res.json());
    expect(`${res.statusCode} ${code ?? role ?? ''}`).toBe(answer);
    expect(room).toBe(code === undefined ? `lesson-${LESSON_ID}` : undefined);
    expect(next).not.toHaveBeenCalled();
  });
});
