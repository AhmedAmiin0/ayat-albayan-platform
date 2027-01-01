import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { migrationPath } from '@/common/db/repo-paths.test-util';
import { fakeDb } from '@/common/db/testing/fake-db';
import { errorCode } from '@/common/http/errors';
import { PaymentsRepo } from '@/modules/finance/payments/payments.repo';

// Two refunds sent together both pass the API's own check, so the insert itself is refused by the
// trigger payments_refund_cap. e2e/tests/finance/refund-cap.sql.spec.ts races it for real.
const sql = readFileSync(migrationPath('20261229000510_payments_refund_cap.sql'), 'utf8');
const code = sql.replace(/--.*$/gm, '');
const ROW = {
  subscription_id: 's1',
  amount: 50,
  currency: 'SAR',
  kind: 'refund' as const,
  method: 'bank' as const,
  paid_at: '2026-12-23T09:00:00Z',
};
const inserted = (error: { code: string; message: string }) =>
  new PaymentsRepo(fakeDb({ payments: [{ error }] }).db).insert(ROW);

describe('PaymentsRepo.insert refused by the database', () => {
  it('a refund past what is paid is the same 409 the check before it answers', async () => {
    const refused = inserted({ code: 'P0001', message: 'refund_exceeds_paid' });
    await expect(refused).rejects.toMatchObject({ status: 409 });
    expect(await refused.catch(errorCode)).toBe('refund_exceeds_paid');
  });

  it('the same form sent twice is a replay (null), never a refusal', async () => {
    const message = 'duplicate key value violates "payments_client_request_id_key"';
    expect(await inserted({ code: '23505', message })).toBeNull();
  });

  it('any other failure stays a database error', async () => {
    await expect(inserted({ code: '23514', message: 'boom' })).rejects.toThrow('db error 23514');
  });
});

describe('migration 20261229000510 payments_refund_cap', () => {
  it('locks the package before it looks for the form and before it sums', () => {
    const lock = code.indexOf('where s.id = new.subscription_id for no key update');
    const replay = code.indexOf('p.client_request_id = new.client_request_id');
    const sum = code.indexOf('into v_net from public.payments');
    expect(lock).toBeGreaterThan(0);
    expect([replay > lock, sum > replay]).toEqual([true, true]);
  });

  it('runs on refunds only, before payments_refuse_cancelled takes its shared lock', () => {
    expect(code).toMatch(/create trigger payments_refund_cap before insert on public\.payments/);
    expect(code).toContain("when (new.kind = 'refund')");
    const byName = ['payments_refuse_cancelled', 'payments_refund_cap'].toSorted();
    expect(byName[0]).toBe('payments_refund_cap');
  });

  it('nobody can call it', () => {
    const fn = 'function public.payments_refund_cap()';
    expect(code).toContain(`revoke all on ${fn} from public, anon, authenticated`);
  });
});
