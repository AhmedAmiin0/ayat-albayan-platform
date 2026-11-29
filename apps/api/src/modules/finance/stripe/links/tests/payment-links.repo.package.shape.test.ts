import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { PaymentLinksRepo } from '@/modules/finance/stripe/links/payment-links.repo';

describe('PaymentLinksRepo.packageRequestId', () => {
  it('one read of the package’s form id', async () => {
    const { db, calls, trips } = fakeDb({ subscriptions: [{ data: { client_request_id: 'r1' } }] });
    expect(await new PaymentLinksRepo(db).packageRequestId('s1')).toBe('r1');
    expect(trips).toEqual(['subscriptions']);
    expect(calls.map((c) => [c.method, c.args])).toEqual([
      ['select', ['client_request_id']],
      ['eq', ['id', 's1']],
      ['maybeSingle', []],
    ]);
  });

  it('a package without a form id, or none, is null; an error says what failed', async () => {
    const rows = [
      { data: { client_request_id: null } },
      { data: null },
      { error: { message: 'boom' } },
    ];
    const repo = new PaymentLinksRepo(fakeDb({ subscriptions: rows }).db);
    expect(await repo.packageRequestId('s1')).toBeNull();
    expect(await repo.packageRequestId('s2')).toBeNull();
    await expect(repo.packageRequestId('s3')).rejects.toThrow('payment_links package failed: boom');
  });
});
