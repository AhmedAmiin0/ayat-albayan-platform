import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import type { Tx } from '../../support/core/rls';
import { BASE, edit, rolledBack, seed } from '../../support/edit-time';
import { ask, claim, finish, itemOf } from '../../support/platform/work-items';

// Each time a report starts to wait for its PDF, the trigger raises paper_round and writes the item
// report.paper in the same transaction (migration work_items), whoever set pdf_status.

const KIND = 'report.paper';

async function report(tx: Tx, paper: string | null, status = 'submitted') {
  const s = await seed(tx);
  await tx`update public.lessons set status = 'completed' where id = ${s.lesson}`;
  const [row] = await tx<{ id: string }[]>`insert into public.lesson_reports
    (lesson_id, student_id, teacher_id, attendance, status, version, submitted_at, pdf_status)
    values (${s.lesson}, ${s.student}, ${s.teacher.id}, 'on_time',
      ${status}::public.report_status, 1, now(), ${paper}::public.pdf_status) returning id`;
  return { id: row?.id ?? '', seeded: s };
}

const setStatus = (tx: Tx, id: string, status: string) =>
  tx`update public.lesson_reports set pdf_status = ${status}::public.pdf_status where id = ${id}`;

const askMissing = async (tx: Tx) =>
  (await tx<{ n: number }[]>`select public.ask_missing_report_papers() as n`)[0]?.n;

const states = (tx: Tx, id: string) =>
  tx<{ key: string; state: string }[]>`select key, state from public.work_items
    where kind = ${KIND} and subject = ${id} order by id`;

test.describe('the report asks for its paper (SQL)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  for (const [title, paper, status] of [
    ['a draft that is sent', null, 'draft'],
    ['a report whose paper failed and is asked for again', 'failed', 'submitted'],
  ] as const) {
    test(`${title}: one item with the report and its round, however often it is said`, async () => {
      await rolledBack(async (tx) => {
        const { id } = await report(tx, paper, status);
        const send = () => tx`update public.lesson_reports
          set status = 'submitted', pdf_status = 'pending' where id = ${id}`;
        await send();
        await send();
        expect(await states(tx, id)).toEqual([{ key: `${id}:1`, state: 'open' }]);
        expect((await itemOf(tx, `${id}:1`, KIND)).payload).toEqual({ report_id: id, round: 1 });
      });
    });
  }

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
      expect((await itemOf(tx, `${id}:1`, KIND)).payload).toEqual({ report_id: id, round: 1 });
    });
  });

  for (const state of ['stopped', 'failed', 'done']) {
    test(`so does one whose item is ${state}, whatever else waits`, async () => {
      await rolledBack(async (tx) => {
        await askMissing(tx);
        const { id } = await report(tx, 'pending');
        await ask(tx, { subject: randomUUID(), key: 'another', kind: KIND });
        await ask(tx, { subject: id, key: 'other-kind' });
        expect(await askMissing(tx)).toBe(1);
        await tx`update public.work_items set state = ${state}, ended_at = now()
          where kind = ${KIND} and subject = ${id}`;
        expect(await askMissing(tx)).toBe(1);
        expect(await itemOf(tx, `${id}:2`, KIND)).toMatchObject({ state: 'open' });
      });
    });
  }

  for (const [paper, status] of [
    ['failed', 'submitted'],
    ['ready', 'submitted'],
    ['pending', 'draft'],
  ] as const) {
    test(`a ${status} report whose paper is ${paper} gets none`, async () => {
      await rolledBack(async (tx) => {
        await askMissing(tx);
        const { id } = await report(tx, paper, status);
        expect(await askMissing(tx)).toBe(0);
        expect(await states(tx, id)).toEqual([]);
      });
    });
  }

  test('a quiet report stays quiet when it fails and an admin asks again', async () => {
    await rolledBack(async (tx) => {
      const { id } = await report(tx, 'pending');
      await tx`update public.lesson_reports set paper_quiet = true where id = ${id}`;
      await setStatus(tx, id, 'failed');
      await setStatus(tx, id, 'pending');
      expect(await states(tx, id)).toEqual([{ key: `${id}:1`, state: 'open' }]);
      const [row] = await tx`select paper_quiet from public.lesson_reports where id = ${id}`;
      expect(row).toEqual({ paper_quiet: true });
    });
  });
});
