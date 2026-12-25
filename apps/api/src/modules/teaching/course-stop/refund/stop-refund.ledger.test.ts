import { describe, expect, it, vi } from 'vitest';
import type { AuditService } from '@/common/audit/audit.service';
import { conflict } from '@/common/http/errors';
import { ar } from '@/common/infra/i18n/server-text';
import type { PushService } from '@/common/push/push.service';
import type { PaymentsService } from '@/modules/finance/payments';
import { cardRow, REQ, row, SUB } from './stop-refund.fakes';
import { StopRefundLedger } from './stop-refund.ledger';
import { manualRefundKey, type RefundPlan } from './stop-refund.plan';

// The manual refund leg: one refund row per stop and the admins' bell.
const calc = { paid: 290, perLesson: 50, attended: 0, ratePercent: 100, charged: 0, refund: 290 };
const plan = (rows = [cardRow(), row({ method: 'cash' })]): RefundPlan => ({
  sub: SUB,
  pkg: { price: 400, lessonsTotal: 8, attended: 0, studentName: 'ط' },
  calc,
  cards: [
    { paymentId: 'p-card', intent: 'pi_1', currency: 'SAR', refundable: 200, mine: [], unrecorded: 0 },
  ],
  rows,
  requestId: REQ,
  amount: 250,
  split: { cards: [{ id: 'p-card', amount: 200 }], manual: 50 },
  owed: { amount: 40, choice: 'refund_custom' },
});

function ledger() {
  const payments = {
    create: vi.fn((w: { amount: number; note: string; method: string }) =>
      Promise.resolve({ amount: w.amount }),
    ),
  };
  const push = { notifyAdmins: vi.fn() };
  const audits = { record: vi.fn() };
  const l = new StopRefundLedger(
    payments as unknown as PaymentsService,
    push as unknown as PushService,
    audits as unknown as AuditService,
  );
  return { l, payments, push, audits };
}

describe('StopRefundLedger', () => {
  it('records the rest with the manual method, the stop key, the reason; then the bell', async () => {
    const { l, payments, push } = ledger();
    await l.manual({ plan: plan(), amount: 50, actor: { id: 'a1', reason: 'سفر' } });
    expect(payments.create).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 50,
        kind: 'refund',
        method: 'cash',
        clientRequestId: manualRefundKey(REQ),
      }),
      'a1',
    );
    expect(payments.create.mock.calls[0]?.[0].note).toContain('سفر');
    expect(push.notifyAdmins).toHaveBeenCalledWith(
      'payment_due',
      expect.objectContaining({
        subject: `course_stop_refund:${REQ}`,
        vars: { student: 'ط', left: '50 SAR' },
        data: { studentId: SUB.studentId },
      }),
    );
  });

  it('nothing manual: no row, no bell; only card payments → bank by default', async () => {
    const { l, payments, push } = ledger();
    await l.manual({ plan: plan(), amount: 0, actor: { id: 'a1', reason: 'سفر' } });
    expect(payments.create).not.toHaveBeenCalled();
    expect(push.notifyAdmins).not.toHaveBeenCalled();
    await l.manual({ plan: plan([cardRow()]), amount: 5, actor: { id: 'a1', reason: 'سفر' } });
    expect(payments.create.mock.calls[0]?.[0].method).toBe('bank');
  });

  it('a card payment recorded by hand never stamps the manual refund card', async () => {
    const { l, payments } = ledger();
    const rows = [row({ method: 'wallet' }), row({ id: 'p-hand', method: 'card' })];
    await l.manual({ plan: plan(rows), amount: 5, actor: { id: 'a1', reason: 'سفر' } });
    expect(payments.create.mock.calls[0]?.[0].method).toBe('wallet');
  });

  it('audits the Stripe refunds the stop created', async () => {
    const { l, audits } = ledger();
    const result = { amount: 250, card: 200, manual: 50 };
    await l.audit({ plan: plan(), result, stripe: ['re_1'], actorId: 'a1' });
    expect(audits.record).toHaveBeenCalledWith(
      expect.objectContaining({
        entity: 'subscriptions',
        entityId: SUB.id,
        action: 'stop_refund',
        after: { ...result, stripe_refunds: ['re_1'], client_request_id: REQ },
      }),
    );
  });
});

describe('StopRefundLedger.failed', () => {
  it('the admins’ bell names the refund that did not finish, keyed per stop', async () => {
    const { l, push } = ledger();
    await l.failed(plan(), new Error('stripe down'));
    expect(push.notifyAdmins).toHaveBeenCalledWith(
      'payment_due',
      expect.objectContaining({
        subject: `course_stop_refund_failed:${REQ}`,
        title: expect.stringContaining('250 SAR'),
        bellOnly: true,
      }),
    );
  });

  it('another refund took the money first: the bell never asks for a transfer by hand', async () => {
    const { l, push } = ledger();
    await l.failed(plan(), conflict('refund_exceeds_paid'));
    const title = ar.courseActions.stop.refundChangedBell;
    expect(title).not.toContain('{amount}');
    expect(push.notifyAdmins).toHaveBeenCalledWith('payment_due', expect.objectContaining({ title }));
  });
});
