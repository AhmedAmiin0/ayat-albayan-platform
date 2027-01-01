import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { errorCode } from '@/common/http/errors';
import { migrationPath } from '@/common/db/repo-paths.test-util';
import { PaymentsRepo } from './payments.repo';

// Removing a payment may not leave the package with more refunded than paid: the check and the
// delete run in one locked transaction (payment_remove).
const sql = readFileSync(migrationPath('20261229000501_payment_remove.sql'), 'utf8');
const code = sql.replace(/--.*$/gm, '');
const codeOf = (p: Promise<unknown>) => p.then(() => 'ok', (e: unknown) => errorCode(e));

describe('PaymentsRepo.remove', () => {
  it('calls payment_remove with the id, one trip', async () => {
    const { db, calls, trips } = fakeDb({ 'rpc:payment_remove': [{ data: true }] });
    await new PaymentsRepo(db).remove('p1');
    expect(calls.map((c) => [c.method, c.args])).toEqual([['rpc', [{ p_payment: 'p1' }]]]);
    expect(trips).toEqual(['rpc:payment_remove']);
  });

  it.each(['payment_covers_refund', 'payment_not_found'])('%s → refused with that code', async (c) => {
    const { db } = fakeDb({ 'rpc:payment_remove': [{ error: { message: c } }] });
    expect(await codeOf(new PaymentsRepo(db).remove('p1'))).toBe(c);
  });

  it('any other failure is thrown, never swallowed', async () => {
    const { db } = fakeDb({ 'rpc:payment_remove': [{ error: { code: '23503', message: 'fk' } }] });
    await expect(new PaymentsRepo(db).remove('p1')).rejects.toThrow();
  });
});

describe('migration 20261229000501 payment_remove', () => {
  it('locks the package, then the payment, checks the net without it, then deletes', () => {
    const lockSub = code.indexOf('from public.subscriptions s where s.id = v_sub for update');
    const lockPay = code.indexOf('where p.id = p_payment for update');
    const check = code.indexOf("raise exception 'payment_covers_refund'");
    const remove = code.indexOf('delete from public.payments where id = p_payment');
    expect(lockSub).toBeGreaterThan(0);
    expect([lockPay > lockSub, check > lockPay, remove > check]).toEqual([true, true, true]);
    expect(code).toMatch(/p\.subscription_id = v_sub and p\.id <> p_payment/);
  });

  it('only a payment can cover a refund; service role only', () => {
    expect(code).toMatch(/v_kind = 'payment' and v_net < 0/);
    const fn = 'function public.payment_remove(uuid)';
    expect(code).toContain(`revoke execute on ${fn} from public, anon, authenticated`);
    expect(code).toContain(`grant execute on ${fn} to service_role`);
  });
});
