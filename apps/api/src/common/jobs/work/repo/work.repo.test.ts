import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { migrationPath } from '@/common/db/repo-paths.test-util';
import { fakeDb } from '@/common/db/testing/fake-db';
import { aClaimedItem } from '@/common/jobs/work/testing/item';
import { WorkRepo } from './work.repo';

// The RPCs of migration 20261229000900; e2e/tests/platform/work-items*.sql.spec.ts proves the SQL.

const ROW = aClaimedItem().of('report.paper', { report_id: 'r1' }).build();
const CLAIM = {
  lane: 'paper',
  kinds: ['report.paper'],
  atOnce: 1,
  take: 1,
  holdMs: 130_000,
} as const;
const REQUEST = { kind: 'report.paper', subject: 'r1', key: 'r1:1', payload: { round: 1 } };

describe('WorkRepo', () => {
  it('claim: the lane, its kinds in order, the limit and the hold in one RPC', async () => {
    const { db, argsOf } = fakeDb({ 'rpc:claim_work': [{ data: [{ ...ROW, subject: 'r1' }] }] });
    await expect(new WorkRepo(db).claim(CLAIM)).resolves.toEqual([ROW]);
    expect(argsOf('rpc:claim_work', 'rpc')).toEqual([
      { p: { lane: 'paper', kinds: ['report.paper'], at_once: 1, take: 1, hold_ms: 130_000 } },
    ]);
  });

  it('claim: one item only, for a ticket that names it', async () => {
    const { db, argsOf } = fakeDb({ 'rpc:claim_work': [{ data: [] }] });
    await expect(new WorkRepo(db).claim({ ...CLAIM, item: 7 })).resolves.toEqual([]);
    expect(argsOf('rpc:claim_work', 'rpc')).toEqual([{ p: expect.objectContaining({ id: 7 }) }]);
  });

  it('due: what may be handed on, without holding it', async () => {
    const rows = [{ id: 7, kind: 'report.paper', tries: 0 }];
    const { db, argsOf } = fakeDb({ 'rpc:due_work': [{ data: rows }] });
    const query = { kinds: ['report.paper'], limit: 500 };
    await expect(new WorkRepo(db).due(query)).resolves.toEqual(rows);
    expect(argsOf('rpc:due_work', 'rpc')).toEqual([{ p_kinds: ['report.paper'], p_limit: 500 }]);
  });

  it('claim: a row of the wrong shape fails the look instead of being handed on', async () => {
    const { db } = fakeDb({ 'rpc:claim_work': [{ data: [{ ...ROW, tries: 0 }] }] });
    await expect(new WorkRepo(db).claim(CLAIM)).rejects.toThrow();
  });

  it.each([true, false])('finish: the token of the hold and the result; kept: %s', async (kept) => {
    const { db, argsOf } = fakeDb({ 'rpc:finish_work': [{ data: kept }] });
    const retry = { state: 'retry', code: 'threw', wait_ms: 9_000 } as const;
    await expect(new WorkRepo(db).finish(ROW, retry)).resolves.toBe(kept);
    expect(argsOf('rpc:finish_work', 'rpc')).toEqual([
      { p_id: 7, p_token: ROW.token, p_result: retry },
    ]);
  });

  it('add: many in one RPC, in their order; says how many were new', async () => {
    const { db, argsOf } = fakeDb({ 'rpc:enqueue_work_items': [{ data: 1 }] });
    await expect(new WorkRepo(db).add([REQUEST, REQUEST])).resolves.toBe(1);
    expect(argsOf('rpc:enqueue_work_items', 'rpc')).toEqual([{ p_items: [REQUEST, REQUEST] }]);
  });

  it('failedSince: by the time each one ended, and no more rows than asked for', async () => {
    const { db, calls, argsOf } = fakeDb({ work_items: [{ data: [{ id: 1 }, { id: 2 }] }] });
    const asked = { kind: 'report.paper', from: new Date('2026-12-24T09:00:00Z'), upTo: 6 };
    await expect(new WorkRepo(db).failedSince(asked)).resolves.toBe(2);
    expect(calls.filter((c) => c.method === 'eq').map((c) => c.args)).toEqual([
      ['kind', 'report.paper'],
      ['state', 'failed'],
    ]);
    expect(argsOf('work_items', 'gte')).toEqual(['ended_at', '2026-12-24T09:00:00.000Z']);
    expect(argsOf('work_items', 'limit')).toEqual([6]);
  });

  it('failedSince: a database error is thrown, never read as «none»', async () => {
    const { db } = fakeDb({ work_items: [{ error: { message: 'timeout' } }] });
    const asked = { kind: 'report.paper', from: new Date(0), upTo: 6 };
    await expect(new WorkRepo(db).failedSince(asked)).rejects.toThrow('timeout');
  });

  it('clean and health: parsed answers', async () => {
    const health = {
      kind: 'report.paper',
      waiting: 2,
      held: 0,
      failed: 1,
      oldest_due_at: '2026-12-24T12:00:00+00:00',
    };
    const { db } = fakeDb({
      'rpc:clean_work_items': [{ data: { late: 1, removed: 4 } }],
      'rpc:work_health': [{ data: [health] }],
    });
    const repo = new WorkRepo(db);
    await expect(repo.clean()).resolves.toEqual({ late: 1, removed: 4 });
    await expect(repo.health()).resolves.toEqual([health]);
  });

  it.each(['claim_work', 'finish_work', 'enqueue_work_items', 'clean_work_items', 'work_health'])(
    '%s: a database error is thrown',
    async (fn) => {
      const { db } = fakeDb({ [`rpc:${fn}`]: [{ error: { message: 'timeout' } }] });
      const repo = new WorkRepo(db);
      const calls = {
        claim_work: () => repo.claim(CLAIM),
        finish_work: () => repo.finish(ROW, { state: 'done' }),
        enqueue_work_items: () => repo.add([REQUEST]),
        clean_work_items: () => repo.clean(),
        work_health: () => repo.health(),
      };
      await expect(calls[fn as keyof typeof calls]()).rejects.toThrow('timeout');
    },
  );
});

describe('migration 20261229000900, read as text', () => {
  const sql = readFileSync(migrationPath('20261229000900_work_items.sql'), 'utf8')
    .split('\n')
    .filter((line) => !line.startsWith('--'))
    .join('\n')
    .trim();

  it('the service role may read the rows and nothing else', () => {
    expect(sql).toContain(
      'revoke all on public.work_items from anon, authenticated, service_role;\n' +
        'grant select on public.work_items to service_role;',
    );
  });

  it('ends by telling the REST service about the new functions', () => {
    expect(sql.endsWith("notify pgrst, 'reload schema';")).toBe(true);
  });
});
