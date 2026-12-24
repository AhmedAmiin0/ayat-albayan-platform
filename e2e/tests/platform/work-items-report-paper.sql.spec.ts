import { expect, test } from '@playwright/test';
import type { Tx } from '../../support/core/rls';
import { BASE, edit, rolledBack, seed } from '../../support/edit-time';
import { claim, finish, itemOf } from '../../support/platform/work-items';

// Each time a report starts to wait for its PDF, the trigger raises paper_round and writes the item
// report.paper in the same transaction (migration work_items), whoever set pdf_status.

const KIND = 'report.paper';

async function report(tx: Tx, status: 'ready' | 'failed' | 'rendering' | 'pending') {
  const s = await seed(tx);
  await tx`update public.lessons set status = 'completed' where id = ${s.lesson}`;
  const [row] = await tx<{ id: string }[]>`insert into public.lesson_reports
    (lesson_id, student_id, teacher_id, attendance, status, version, submitted_at, pdf_status)
    values (${s.lesson}, ${s.student}, ${s.teacher.id}, 'on_time', 'submitted', 1, now(),
      ${status}::public.pdf_status) returning id`;
  return { id: row?.id ?? '', seeded: s };
}

const setStatus = (tx: Tx, id: string, status: string) =>
  tx`update public.lesson_reports set pdf_status = ${status}::public.pdf_status where id = ${id}`;

const askMissing = async (tx: Tx, quietBefore: string | null = null) =>
  (
    await tx<{ n: number }[]>`
    select public.ask_missing_report_papers(${quietBefore}::timestamptz) as n`
  )[0]?.n;

const states = (tx: Tx, id: string) =>
  tx<{ key: string; state: string }[]>`select key, state from public.work_items
    where kind = ${KIND} and subject = ${id} order by id`;

test.describe('the report asks for its paper (SQL)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('turning to pending writes one item with the report and its round', async () => {
    await rolledBack(async (tx) => {
      const { id } = await report(tx, 'failed');
      await setStatus(tx, id, 'pending');
      await setStatus(tx, id, 'pending');
      expect(await states(tx, id)).toEqual([{ key: `${id}:1`, state: 'open' }]);
      expect((await itemOf(tx, `${id}:1`, KIND)).payload).toEqual({
        report_id: id,
        round: 1,
        quiet: false,
      });
    });
  });

  test('asked again while it prints: a new round waits behind the one in hand', async () => {
    await rolledBack(async (tx) => {
      const { id } = await report(tx, 'ready');
      await setStatus(tx, id, 'pending');
      const item = await itemOf(tx, `${id}:1`, KIND);
      const [held] = await claim(tx, { kinds: [KIND], id: item.id, atOnce: 99 });
      await setStatus(tx, id, 'rendering');
      await setStatus(tx, id, 'pending');
      const next = await itemOf(tx, `${id}:2`, KIND);
      expect(await claim(tx, { kinds: [KIND], id: next.id, atOnce: 99 })).toHaveLength(0);
      await finish(tx, held ?? item, { state: 'done' });
      expect(await claim(tx, { kinds: [KIND], id: next.id, atOnce: 99 })).toHaveLength(1);
    });
  });

  test('an edited lesson time asks for the paper too', async () => {
    await rolledBack(async (tx) => {
      const { id, seeded: s } = await report(tx, 'ready');
      const flags = { refresh_pdf: true };
      await edit(tx, { s, status: 'completed', from: BASE, to: BASE, durationMin: 60, flags });
      expect(await states(tx, id)).toEqual([{ key: `${id}:1`, state: 'open' }]);
    });
  });

  test('any other change of the report asks for nothing', async () => {
    await rolledBack(async (tx) => {
      const { id } = await report(tx, 'pending');
      await setStatus(tx, id, 'rendering');
      await setStatus(tx, id, 'ready');
      await tx`update public.lesson_reports set notes = 'x' where id = ${id}`;
      expect(await states(tx, id)).toEqual([]);
    });
  });

  test('a waiting report without an item gets one, once', async () => {
    await rolledBack(async (tx) => {
      await askMissing(tx);
      const { id } = await report(tx, 'rendering');
      expect(await askMissing(tx)).toBe(1);
      expect(await askMissing(tx)).toBe(0);
      expect(await states(tx, id)).toEqual([{ key: `${id}:1`, state: 'open' }]);
    });
  });

  test('a report of a restored copy gets a quiet one', async () => {
    await rolledBack(async (tx) => {
      await askMissing(tx);
      const { id } = await report(tx, 'pending');
      expect(await askMissing(tx, '2099-01-01T00:00:00Z')).toBe(1);
      expect((await itemOf(tx, `${id}:1`, KIND)).payload).toMatchObject({ quiet: true });
    });
  });
});
