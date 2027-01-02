import { standInTeachersSchema } from '@ab/shared';
import { NotFoundException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LESSON_ID } from '@/modules/teaching/lessons/lessons.fakes';
import { AskedLessonsRepo } from '@/modules/teaching/lessons/reschedule/stand-in/asked';
import { StandInOptions } from '@/modules/teaching/lessons/reschedule/stand-in/teachers';
import { aLessonRow } from '@/modules/teaching/lessons/reschedule/stand-in/tests/asked-lesson.builder';
import {
  person,
  standInWorld,
  type World,
} from '@/modules/teaching/lessons/reschedule/stand-in/tests/stand-in-world.fakes';

const HUDA = 'e2000000-0000-4000-8000-000000000001';
const REGULAR = 'e2000000-0000-4000-8000-000000000002';

function setup(lesson: ReturnType<typeof aLessonRow> | null, timeOff: World['timeOff'] = []) {
  const world = standInWorld({
    teachers: [
      person({ id: HUDA, name: 'هدى' }),
      person({ id: REGULAR, name: 'محمود', gender: 'male' }),
    ],
    timeOff,
    more: { lessons: [{ data: lesson ? [lesson.build()] : [] }, { data: [] }] },
  });
  const service = new StandInOptions(new AskedLessonsRepo(world.db), world.candidates);
  return { ...world, options: () => service.of(LESSON_ID) };
}

describe('StandInOptions.of: everybody for one lesson', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-10-02T10:00:00Z'), toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('the server time and the teachers who fit', async () => {
    const answer = await setup(aLessonRow()).options();
    expect(answer.server_now).toBe('2026-10-02T10:00:00.000Z');
    expect(answer.items.map((t) => t.name)).toEqual(['هدى']);
    expect(standInTeachersSchema.safeParse(answer).success).toBe(true);
  });

  it('a lesson a stand-in holds: its regular teacher comes first, a man for a girl too', async () => {
    const held = aLessonRow().heldBy('e2000000-0000-4000-8000-000000000009', REGULAR);
    const { items } = await setup(held).options();
    expect(items.map((t) => [t.name, t.is_regular])).toEqual([
      ['محمود', true],
      ['هدى', false],
    ]);
  });

  it('says when a leave of the regular teacher still covers the hour: it cannot go back', async () => {
    const held = aLessonRow().heldBy('e2000000-0000-4000-8000-000000000009', REGULAR);
    const day = { starts_at: '2026-10-03T21:00:00+00:00', ends_at: '2026-10-04T21:00:00+00:00' };
    const away = await setup(held, [{ teacher_id: REGULAR, ...day }]).options();
    expect([away.regular_on_leave, away.items.map((t) => t.name)]).toEqual([true, ['هدى']]);
    expect((await setup(held).options()).regular_on_leave).toBe(false);
  });

  it('a lesson nobody knows: 404, and no teacher is read', async () => {
    const { options, trips } = setup(null);
    await expect(options()).rejects.toBeInstanceOf(NotFoundException);
    expect(trips).toEqual(['lessons']);
  });

  it('a lesson decided meanwhile: 409 with what it is now', async () => {
    const { options, trips } = setup(aLessonRow().status('cancelled_by_teacher'));
    await expect(options()).rejects.toMatchObject({
      status: 409,
      response: { code: 'invalid_transition', from: 'cancelled_by_teacher' },
    });
    expect(trips).toEqual(['lessons']);
  });
});
