import type { Gender } from '@ab/catalog';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TEACHER_ID } from '@/modules/teaching/lessons/lessons.fakes';
import {
  askedLesson,
  standInRow,
} from '@/modules/teaching/lessons/reschedule/stand-in/asked/asked-lesson.mapper';
import { aLessonRow } from '@/modules/teaching/lessons/reschedule/stand-in/tests/asked-lesson.builder';
import {
  person,
  standInWorld,
} from '@/modules/teaching/lessons/reschedule/stand-in/tests/stand-in-world.fakes';

const WOMAN = person({ id: 'huda', name: 'هدى' });
const MAN = person({ id: 'omar', name: 'عمر', gender: 'male' });
const wishing = (gender: Gender, teacher_gender_pref: Gender | null) =>
  standInRow(askedLesson(aLessonRow().of({ gender, teacher_gender_pref }).build()));

type Row = ReturnType<typeof wishing>;

/** The names of the list, and the one proposed for the row of a leave. */
async function offered(row: Row, onlyWomen: boolean) {
  const teachers = [WOMAN, MAN];
  const { items: list } = await standInWorld({ teachers, onlyWomen }).candidates.rank(row);
  const proposed = await standInWorld({ teachers, onlyWomen }).candidates.propose([row]);
  return [list.map(({ name }) => name), proposed.get(row.id)?.name ?? null];
}

describe('stand-ins while only women teach girls (gender_rule, docs/03 R-OPEN)', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-10-02T10:00:00Z'), toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('no man is offered for a girl, and a wish for a man in her file says nothing', async () => {
    expect(await offered(wishing('female', null), true)).toEqual([['هدى'], 'هدى']);
    expect(await offered(wishing('female', 'male'), true)).toEqual([['هدى'], 'هدى']);
  });

  it('a boy’s wish counts as before', async () => {
    expect(await offered(wishing('male', 'male'), true)).toEqual([['عمر'], 'عمر']);
  });

  it('a boy’s wish counts in the same leave as a girl whose wish does not', async () => {
    const girl = { ...wishing('female', 'male'), id: 'of-a-girl' };
    const boy = { ...wishing('male', 'male'), id: 'of-a-boy' };
    const world = standInWorld({ teachers: [WOMAN, MAN], onlyWomen: true });
    const proposed = await world.candidates.propose([girl, boy]);
    expect([girl, boy].map(({ id }) => proposed.get(id)?.name)).toEqual(['هدى', 'عمر']);
  });

  it('the rule off: the lists are as they were', async () => {
    expect(await offered(wishing('female', null), false)).toEqual([['هدى'], 'هدى']);
    expect(await offered(wishing('female', 'male'), false)).toEqual([[], null]);
  });

  it('her own teacher comes first on the day he is back, whatever the rule says', async () => {
    const own = person({ id: TEACHER_ID, name: 'خالد', gender: 'male' });
    const held = aLessonRow().heldBy('huda', TEACHER_ID).build();
    const row = standInRow(askedLesson(held));
    const teachers = [WOMAN, own, MAN];
    const { items: list } = await standInWorld({ teachers, onlyWomen: true }).candidates.rank(row);
    expect(list.map(({ name }) => name)).toEqual(['خالد']);
  });
});
