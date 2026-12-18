import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import { seedWordMarks, type WordMarksSeed } from '../../support/teaching/word-marks-seed';

// docs/78 Part 1 (migration 20261223000100): a highlighter band is saved by the teacher's batch
// beside the rings; it needs its size and colour, a ring refuses them, and a replay saves once.
// Rolled back; database only.

const KEY = '5b1c2b3d-4e5f-4a6b-8c7d-0e1f2a3b4c5e';
const RING = 'd1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f';
const BAND = 'e1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f';
const VERSION = 'c'.repeat(64);

type Mark = Record<string, string | number>;

const book = async (tx: Tx) => {
  const [b] = await tx<{ id: string }[]>`insert into public.lesson_books
    (title, status, version, page_count, audience, enabled)
    values ('نور البيان', 'ready', ${VERSION}, 3, 'all_teachers', true) returning id`;
  if (!b) throw new Error('book not written');
  return b.id;
};

const save = (tx: Tx, input: { s: WordMarksSeed; marks: Mark[]; key?: string }) =>
  tx<{ saved: number; replayed: boolean }[]>`select * from public.save_page_marks(
    ${input.key ?? KEY}, ${input.s.lessonId}, ${input.s.studentId}, ${input.s.teacher},
    ${tx.json(input.marks)})`;

const placed = (bookId: string, id: string) => ({
  id,
  book_id: bookId,
  book_version: VERSION,
  page: 2,
  x: 0.1,
  y: 0.2,
});

const refused = (tx: Tx, run: () => Promise<unknown>) =>
  tx.savepoint(run).then(
    () => 'saved',
    (e: unknown) => String(e),
  );

test.describe('lesson_page_marks highlight bands (docs/78)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a band and a ring save in one batch; a replay saves once', async () => {
    await rolledBack(async (tx) => {
      const s = await seedWordMarks(tx);
      const bookId = await book(tx);
      const marks = [
        { ...placed(bookId, RING), kind: 'mistake' },
        { ...placed(bookId, BAND), kind: 'highlight', w: 0.5, h: 0.04, color: 'pink' },
      ];
      expect(await save(tx, { s, marks })).toEqual([{ saved: 2, replayed: false }]);
      expect(await save(tx, { s, marks })).toEqual([{ saved: 2, replayed: true }]);
      const rows = await tx<{ kind: string; color: string | null }[]>`select kind, color
        from public.lesson_page_marks where lesson_id = ${s.lessonId} order by kind`;
      expect(rows).toEqual([
        { kind: 'highlight', color: 'pink' },
        { kind: 'mistake', color: null },
      ]);
    });
  });

  test('a band without its size or colour, or off the page, is refused', async () => {
    await rolledBack(async (tx) => {
      const s = await seedWordMarks(tx);
      const bookId = await book(tx);
      const band = { ...placed(bookId, BAND), kind: 'highlight', w: 0.5, h: 0.04, color: 'pink' };
      const { color, ...noColor } = band;
      expect(color).toBe('pink');
      for (const bad of [noColor, { ...band, w: 0.95 }, { ...band, color: 'blue' }]) {
        const run = () => save(tx, { s, marks: [bad] });
        expect(await refused(tx, run)).toContain('lesson_page_marks_band_check');
      }
    });
  });

  test('a ring that carries a colour is refused', async () => {
    await rolledBack(async (tx) => {
      const s = await seedWordMarks(tx);
      const bookId = await book(tx);
      const ring = { ...placed(bookId, RING), kind: 'note', color: 'yellow' };
      const run = () => save(tx, { s, marks: [ring] });
      expect(await refused(tx, run)).toContain('lesson_page_marks_band_check');
    });
  });
});
