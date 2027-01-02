import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { AutomaticLinksRepo } from '@/modules/finance/stripe/links/automatic/automatic-links.repo';
import { linkRow } from '@/modules/finance/stripe/testing/stripe-mocks.fakes';

const SELECT =
  '*, student:students(id, code, name), subscription:subscriptions(price_source), ' +
  'renewal:package_renewals!package_renewals_link_id_fkey!inner(link_id)';

describe('AutomaticLinksRepo.has', () => {
  it('a link is automatic when a finished package stands with it', async () => {
    const t = fakeDb({ package_renewals: [{ data: { link_id: 'l1' } }, { data: null }] });
    const repo = new AutomaticLinksRepo(t.db);
    expect(await repo.has('l1')).toBe(true);
    expect(await repo.has('l2')).toBe(false);
    expect(t.argsOf('package_renewals', 'eq')).toEqual(['link_id', 'l1']);
  });
});

describe('AutomaticLinksRepo.list', () => {
  it('any student: one read, newest first, at most 200', async () => {
    const t = fakeDb({ payment_links: [{ data: [linkRow()] }] });
    expect(await new AutomaticLinksRepo(t.db).list(null)).toEqual([linkRow()]);
    expect(t.trips).toEqual(['payment_links']);
    expect(t.argsOf('payment_links', 'select')).toEqual([SELECT]);
    expect(t.argsOf('payment_links', 'order')).toEqual(['created_at', { ascending: false }]);
    expect(t.argsOf('payment_links', 'limit')).toEqual([200]);
    expect(t.argsOf('payment_links', 'in')).toBeUndefined();
  });

  it('her students only: by their ids, a hundred at a time; none without a student', async () => {
    const t = fakeDb({ payment_links: [{ data: [linkRow()] }, { data: [linkRow({ id: 'l2' })] }] });
    const repo = new AutomaticLinksRepo(t.db);
    const students = Array.from({ length: 101 }, (_, i) => `s${i}`);
    expect((await repo.list(students)).map((l) => l.id)).toEqual([linkRow().id, 'l2']);
    expect(t.argsOf('payment_links', 'in')).toEqual(['student_id', students.slice(0, 100)]);
    expect(await repo.list([])).toEqual([]);
    expect(t.trips).toHaveLength(2);
  });

  it('a failed read is an error, never an empty list', async () => {
    const boom = { message: 'boom', code: 'XX000' };
    const t = fakeDb({ payment_links: [{ error: boom }], package_renewals: [{ error: boom }] });
    const repo = new AutomaticLinksRepo(t.db);
    await expect(repo.list(null)).rejects.toThrow();
    await expect(repo.has('l1')).rejects.toThrow();
  });
});
