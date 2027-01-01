import { expect, it } from 'vitest';
import {
  askedLesson,
  standInRow,
} from '@/modules/teaching/lessons/reschedule/stand-in/asked/asked-lesson.mapper';
import { aLessonRow } from '@/modules/teaching/lessons/reschedule/stand-in/tests/asked-lesson.builder';
import {
  person,
  standInWorld,
} from '@/modules/teaching/lessons/reschedule/stand-in/tests/stand-in-world.fakes';

it('says who can be told: an account that is there and not switched off (docs/83 §5.7)', async () => {
  const teachers = [
    person({ id: 'huda', isTest: false }),
    person({ id: 'amal', isTest: false, disabledAt: '2026-09-01T00:00:00Z' }),
    person({ id: 'sara' }),
  ];
  const row = standInRow(
    askedLesson(aLessonRow().at('2036-10-05T14:00Z', '2036-10-05T14:45Z').build()),
  );
  const { items: ranked } = await standInWorld({ teachers }).candidates.rank(row);
  const told = Object.fromEntries(ranked.map(({ id, has_login }) => [id, has_login]));
  expect(told).toEqual({ huda: true, amal: false, sara: false });
});
