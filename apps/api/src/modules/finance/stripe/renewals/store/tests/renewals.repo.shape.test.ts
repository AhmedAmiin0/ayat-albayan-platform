import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { RenewalsRepo } from '@/modules/finance/stripe/renewals/store/renewals.repo';
import { aRow, NOW } from '@/modules/finance/stripe/renewals/tests/renewal.builder';

const at = NOW.toISOString();
const ROW = [{ subscription_id: 'p1' }];

function repoOver(results: Record<string, FakeResult[]>) {
  const fake = fakeDb(results);
  const all = (method: string) => fake.calls.filter((c) => c.method === method).map((c) => c.args);
  return { ...fake, all, repo: new RenewalsRepo(fake.db) };
}

beforeEach(() => vi.useFakeTimers({ now: NOW }));
afterEach(() => vi.useRealTimers());

describe('RenewalsRepo: the rows of package_renewals', () => {
  it.each([true, false])('note(%s): one call of the database, how many are new', async (on) => {
    const { repo, trips, all } = repoOver({ 'rpc:note_finished_packages': [{ data: 3 }] });
    expect(await repo.note(on)).toBe(3);
    expect(trips).toEqual(['rpc:note_finished_packages']);
    expect(all('rpc')).toEqual([[{ p_on: on }]]);
  });

  it('open: every row that is not closed, the oldest first', async () => {
    const { repo, all } = repoOver({ package_renewals: [{ data: [aRow()] }] });
    expect(await repo.open()).toEqual([aRow()]);
    expect(all('neq')).toEqual([['state', 'closed']]);
    expect(all('order')).toEqual([['found_at'], ['subscription_id']]);
    expect(all('select')[0]?.[0]).not.toContain('*');
  });

  it('byLink: the row of a link, or null', async () => {
    const { repo, all } = repoOver({ package_renewals: [{ data: aRow() }, {}] });
    expect(await repo.byLink('l1')).toEqual(aRow());
    expect(all('eq')).toEqual([['link_id', 'l1']]);
    expect(await repo.byLink('l2')).toBeNull();
  });

  it('move: only from the state it was read in; the time of the step is kept', async () => {
    const { repo, all } = repoOver({ package_renewals: [{ data: ROW }, { data: [] }] });
    const moved = { id: 'p1', from: 'waiting', to: 'link_sent', linkId: 'l1' } as const;
    expect(await repo.move(moved)).toBe(true);
    expect(all('update')).toEqual([[{ state: 'link_sent', changed_at: at, link_id: 'l1' }]]);
    expect(all('eq')).toEqual([
      ['subscription_id', 'p1'],
      ['state', 'waiting'],
    ]);
    expect(await repo.move(moved)).toBe(false);
  });

  it('move without a link leaves the link of the row alone', async () => {
    const { repo, all } = repoOver({ package_renewals: [{ data: ROW }] });
    await repo.move({ id: 'p1', from: 'link_sent', to: 'notice_sent' });
    expect(all('update')).toEqual([[{ state: 'notice_sent', changed_at: at }]]);
  });

  it('close: the reason, once; a closed row keeps its first one', async () => {
    const { repo, all } = repoOver({ package_renewals: [{}] });
    await repo.close('p1', 'renewed');
    expect(all('update')).toEqual([[{ state: 'closed', why: 'renewed', changed_at: at }]]);
    expect(all('eq')).toEqual([['subscription_id', 'p1']]);
    expect(all('neq')).toEqual([['state', 'closed']]);
  });

  it('forget: deletes the row only while it waits', async () => {
    const { repo, calls } = repoOver({ package_renewals: [{}] });
    await repo.forget('p1');
    expect(calls.map((c) => [c.method, ...c.args])).toEqual([
      ['delete'],
      ['eq', 'subscription_id', 'p1'],
      ['eq', 'state', 'waiting'],
    ]);
  });

  it('told: the reason alone, so the silence is still counted from the last step', async () => {
    const { repo, all } = repoOver({ package_renewals: [{}] });
    await repo.told('p1', 'no_answer');
    expect(all('update')).toEqual([[{ told_why: 'no_answer' }]]);
    expect(all('eq')).toEqual([['subscription_id', 'p1']]);
  });

  it('a failed write is an error', async () => {
    const boom = { error: { code: 'XX000', message: 'boom' } };
    const { repo } = repoOver({
      package_renewals: [boom, boom],
      'rpc:note_finished_packages': [boom],
    });
    await expect(repo.told('p1', 'price')).rejects.toThrow('boom');
    await expect(repo.close('p1', 'price')).rejects.toThrow('boom');
    await expect(repo.note(true)).rejects.toThrow('boom');
  });
});
