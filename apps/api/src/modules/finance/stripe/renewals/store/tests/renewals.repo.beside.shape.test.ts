import { alertDedupKey } from '@ab/money';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { RenewalsRepo } from '@/modules/finance/stripe/renewals/store/renewals.repo';
import { ago, NOW } from '@/modules/finance/stripe/renewals/tests/renewal.builder';

const at = NOW.toISOString();

function repoOver(results: Record<string, FakeResult[]>) {
  const fake = fakeDb(results);
  const all = (method: string) => fake.calls.filter((c) => c.method === method).map((c) => c.args);
  return { ...fake, all, repo: new RenewalsRepo(fake.db) };
}

beforeEach(() => vi.useFakeTimers({ now: NOW }));
afterEach(() => vi.useRealTimers());

describe('RenewalsRepo: what only a renewal changes on a link', () => {
  it('attach: an open link without a package, or with this very one', async () => {
    const { repo, all, trips } = repoOver({
      payment_links: [{ data: [{ id: 'l1' }] }, { data: [] }],
    });
    expect(await repo.attach('l1', 'own')).toBe(true);
    expect(trips).toEqual(['payment_links']);
    expect(all('update')).toEqual([[{ subscription_id: 'own', updated_at: at }]]);
    expect(all('eq')).toEqual([
      ['id', 'l1'],
      ['status', 'open'],
    ]);
    expect(all('or')).toEqual([['subscription_id.is.null,subscription_id.eq.own']]);
    expect(await repo.attach('l1', 'own')).toBe(false);
  });

  it('renewLink: a new end while its stored status is open, whatever its old end', async () => {
    const until = new Date(ago(-168));
    const { repo, all } = repoOver({ payment_links: [{ data: [{ id: 'l1' }] }, { data: [] }] });
    expect(await repo.renewLink('l1', until)).toBe(true);
    expect(all('update')).toEqual([[{ expires_at: ago(-168), updated_at: at }]]);
    expect(all('eq')).toEqual([
      ['id', 'l1'],
      ['status', 'open'],
    ]);
    expect(await repo.renewLink('l1', until)).toBe(false);
  });
});

describe('RenewalsRepo.withdraw: our queued messages never leave', () => {
  it('fails our own three while queued, not one that is being sent', async () => {
    const { repo, all, trips } = repoOver({ messages: [{}] });
    await repo.withdraw('p1');
    expect(trips).toEqual(['messages']);
    const failed = { status: 'failed', error_code: 'stale', next_attempt_at: null };
    expect(all('update')[0]?.[0]).toMatchObject(failed);
    const keys = ['renewal_link:p1', 'package_finished:p1', 'renewal_reply:p1'];
    expect(all('in')).toEqual([['dedup_key', keys]]);
    expect(all('eq')).toEqual([['status', 'queued']]);
    expect(all('is')).toEqual([['created_by', null]]);
    expect(all('or')).toEqual([['error_code.is.null,error_code.neq.sending']]);
  });
});

describe('RenewalsRepo.reopenTasks: the admin’s tasks of the finished package stand again', () => {
  it('only those the system closed, and no message is touched', async () => {
    const { repo, all, trips } = repoOver({ admin_tasks: [{}] });
    await repo.reopenTasks('p1');
    expect(trips).toEqual(['admin_tasks']);
    expect(all('update')).toEqual([[{ done_at: null }]]);
    const keys = [alertDedupKey('renewal', 'p1'), alertDedupKey('unpaid', 'p1')];
    expect(all('in')).toEqual([['dedup_key', keys]]);
    expect(all('is')).toEqual([['done_by', null]]);
  });
});

describe('RenewalsRepo.maker: whose link it is', () => {
  const student = { data: { brought_by: 'sales-1', guardian_id: 'g1' } };
  const leads = { data: [{ assigned_to: 'sales-2' }] };
  const maker = (profiles: FakeResult[]) =>
    repoOver({ students: [student], leads: [leads], profiles });

  it('the first owner who is an enabled assistant or admin', async () => {
    const { repo, all } = maker([{ data: [{ id: 'sales-2' }, { id: 'sales-1' }] }]);
    expect(await repo.maker('s1')).toBe('sales-1');
    expect(all('in')).toContainEqual(['id', ['sales-1', 'sales-2']]);
    expect(all('in')).toContainEqual(['role', ['sales', 'admin']]);
    expect(all('is')).toEqual([['disabled_at', null]]);
    const { repo: other } = maker([{ data: [{ id: 'sales-2' }] }]);
    expect(await other.maker('s1')).toBe('sales-2');
  });

  it('nobody like that: the oldest enabled admin', async () => {
    const { repo, all } = maker([{ data: [] }, { data: { id: 'admin-1' } }]);
    expect(await repo.maker('s1')).toBe('admin-1');
    expect(all('eq')).toContainEqual(['role', 'admin']);
    expect(all('order')).toEqual([['created_at'], ['id']]);
    expect(all('limit')).toEqual([[1]]);
  });

  it('no owner and no admin: null', async () => {
    const { repo } = repoOver({ students: [{}], profiles: [{}] });
    expect(await repo.maker('s1')).toBeNull();
  });
});
