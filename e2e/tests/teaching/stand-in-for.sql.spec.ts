import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import { BASE, HOUR } from '../../support/edit-time';
import { teacher } from '../../support/people/hr';
import { leave, lessonAt, moveLesson, stateOf } from '../../support/teaching/stand-in';

// lessons.stand_in_for and the event of a new stand-in (migration stand_in, docs/81-hr.md §5.4):
// carried from row to row, cleared when the lesson is given back. Rolled back; database only.

async function seed(tx: Tx) {
  const regular = await teacher(tx, { name: 'معلمة الحلقة' });
  const other = await teacher(tx, { name: 'المعلمة البديلة' });
  const third = await teacher(tx, { name: 'بديلة ثانية' });
  const lesson = await lessonAt(tx, { teacher: regular, at: BASE });
  return { regular, other, third, lesson };
}

const from = (lesson: string) => ({ lesson, fromStatus: 'scheduled', at: BASE }) as const;
const regularOf = async (tx: Tx, lesson: string) => (await stateOf(tx, lesson)).stand_in_for;

const eventsOf = (tx: Tx, lesson: string) =>
  tx<{ payload: Record<string, string | null> }[]>`select payload from public.domain_events
    where kind = 'lesson.stand_in_set' and payload ->> 'lesson_id' = ${lesson}`;

test.describe('whose lesson it is while a stand-in holds it', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('carried to a second stand-in and to another hour, cleared when given back', async () => {
    await rolledBack(async (tx) => {
      const { regular, other, third, lesson } = await seed(tx);
      const first = await moveLesson(tx, { ...from(lesson), teacher: other, standInFor: regular });
      expect(await regularOf(tx, first)).toBe(regular);
      const second = await moveLesson(tx, { ...from(first), teacher: third, standInFor: other });
      expect(await regularOf(tx, second)).toBe(regular);
      const later = await moveLesson(tx, { ...from(second), teacher: third, at: BASE + HOUR });
      expect(await regularOf(tx, later)).toBe(regular);
      const back = await moveLesson(tx, { ...from(later), teacher: regular, standInFor: third });
      expect(await regularOf(tx, back)).toBeNull();
    });
  });

  test('another teacher without the mark is a lasting choice', async () => {
    await rolledBack(async (tx) => {
      const { regular, other, third, lesson } = await seed(tx);
      const plain = await moveLesson(tx, { ...from(lesson), teacher: other });
      expect(await regularOf(tx, plain)).toBeNull();
      const marked = await moveLesson(tx, { ...from(plain), teacher: regular, standInFor: other });
      const lasting = await moveLesson(tx, { ...from(marked), teacher: third });
      expect(await regularOf(tx, lasting)).toBeNull();
    });
  });

  test('a new stand-in is one event that names the earliest leave the lesson is in', async () => {
    await rolledBack(async (tx) => {
      const { regular, other, lesson } = await seed(tx);
      await leave(tx, { teacher: regular, from: BASE - HOUR, to: BASE + HOUR });
      const early = await leave(tx, { teacher: regular, from: BASE - 9 * HOUR, to: BASE + HOUR });
      const id = await moveLesson(tx, { ...from(lesson), teacher: other, standInFor: regular });
      const events = await eventsOf(tx, id);
      expect(events.map((e) => e.payload)).toEqual([
        { lesson_id: id, from_lesson_id: lesson, time_off_id: early },
      ]);
    });
  });

  test('outside a leave it names none; a moved or given back lesson tells nothing', async () => {
    await rolledBack(async (tx) => {
      const { regular, other, lesson } = await seed(tx);
      const id = await moveLesson(tx, { ...from(lesson), teacher: other, standInFor: regular });
      const [event] = await eventsOf(tx, id);
      expect(event?.payload).toEqual({
        lesson_id: id,
        from_lesson_id: lesson,
        time_off_id: null,
      });
      const later = await moveLesson(tx, { ...from(id), teacher: other, at: BASE + HOUR });
      expect(await eventsOf(tx, later)).toHaveLength(0);
      const back = await moveLesson(tx, { ...from(later), teacher: regular, standInFor: other });
      expect(await eventsOf(tx, back)).toHaveLength(0);
    });
  });
});
