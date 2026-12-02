import type { Json } from '@ab/db';
import {
  allocatePayment,
  balanceOf,
  type AllocationError,
  type EarningsListQuery,
  type TeacherEarningsBalanceView,
  type TeacherEarningView,
  type TeacherPaymentCreate,
  type TeacherPaymentListQuery,
  type TeacherPaymentResult,
  type TeacherPaymentView,
} from '@ab/money';
import { Injectable } from '@nestjs/common';
import { badRequest, conflict, notFound } from '@/common/http/errors';
import { toEarningView, toPaymentView } from './earnings.mapper';
import { EarningsRepo, type EarningRow, type PaymentRow } from './earnings.repo';
import { EarningsReceipts } from './earnings.receipts';
import type { Page } from '@ab/core';

type Items = { earning_id: string; amount: number }[];

interface Pay {
  teacherId: string;
  actorId: string;
}

/**
 * Per-session teacher earnings (docs/11 §10): the balance cards, the sessions, the payments, and
 * recording a payment against chosen sessions. The ledger rows themselves are written by the
 * database (migration 177); this service only reads them and records payments (migration 178).
 */
@Injectable()
export class EarningsService {
  constructor(
    private readonly queries: EarningsRepo,
    private readonly receipts: EarningsReceipts,
  ) {}

  async balance(teacherId: string): Promise<TeacherEarningsBalanceView> {
    const teacher = await this.queries.teacher(teacherId);
    if (!teacher) throw notFound('teacher_not_found');
    return { ...balanceOf(await this.queries.money(teacherId)), teacher, currency: 'EGP' };
  }

  async sessions(teacherId: string, q: EarningsListQuery): Promise<Page<TeacherEarningView>> {
    const page = await this.queries.sessions(teacherId, q);
    return { ...page, items: page.items.map(toEarningView) };
  }

  async payments(teacherId: string, q: TeacherPaymentListQuery): Promise<Page<TeacherPaymentView>> {
    const page = await this.queries.payments(teacherId, q);
    return { ...page, items: page.items.map(toPaymentView) };
  }

  /**
   * Pays `input.amount` over the ticked sessions (or every unpaid one), oldest lesson first. A
   * retry of the same `clientRequestId` returns the payment already recorded. More than the
   * chosen sessions still owe is 409 `overpayment`; less is a partial payment.
   */
  async record(ctx: Pay, input: TeacherPaymentCreate): Promise<TeacherPaymentResult> {
    const replay = await this.replayOf(ctx.teacherId, input.clientRequestId);
    if (replay) return { payment: replay, replayed: true };
    const items = await this.allocate(ctx.teacherId, input);
    const result = await this.queries.record(payload(ctx, input, items));
    return { payment: await this.payment(result.payment_id), replayed: result.replayed };
  }

  private async allocate(teacherId: string, input: TeacherPaymentCreate): Promise<Items> {
    if (!(await this.queries.teacher(teacherId))) throw notFound('teacher_not_found');
    if (input.receiptPath) await this.receipts.check(teacherId, input.receiptPath);
    const earnings = await this.chosen(teacherId, input.earningIds);
    const plan = allocatePayment({ amount: input.amount, earnings });
    if (!plan.ok) throw allocationError(plan.error);
    return plan.items;
  }

  /** The ticked sessions (each once), or every unpaid one; a ticked id not found is a 404. */
  private async chosen(teacherId: string, earningIds?: string[]): Promise<EarningRow[]> {
    const ids = earningIds ? [...new Set(earningIds)] : undefined;
    const earnings = await this.queries.forPayment(teacherId, ids);
    if (ids && earnings.length !== ids.length) throw notFound('earning_not_found');
    return earnings;
  }

  /** resync_teacher_earnings: after a rate or a payout_count_* setting changed. */
  resync(teacherId: string | undefined): Promise<number> {
    return this.queries.resync(teacherId);
  }

  async payment(id: string): Promise<TeacherPaymentView> {
    const row = await this.queries.payment(id);
    if (!row) throw notFound('payment_not_found');
    return toPaymentView(row);
  }

  /** A payment's signed receipt URL; `teacherId` set → only if it is that teacher's. */
  async receipt(id: string, teacherId?: string) {
    const row = await this.queries.payment(id);
    if (!row || (teacherId && row.teacher_id !== teacherId)) throw notFound('payment_not_found');
    return this.receipts.download(row.receipt_path);
  }

  private async replayOf(teacherId: string, requestId: string): Promise<TeacherPaymentView | null> {
    const row: PaymentRow | null = await this.queries.byRequest(requestId);
    if (!row) return null;
    if (row.teacher_id !== teacherId) throw conflict('request_reused');
    return toPaymentView(row);
  }
}

function allocationError(error: AllocationError): Error {
  if (error === 'invalid_amount') return badRequest('invalid_amount');
  return conflict(error);
}

function payload(ctx: Pay, input: TeacherPaymentCreate, items: Items): Json {
  return {
    actor: ctx.actorId,
    teacher_id: ctx.teacherId,
    client_request_id: input.clientRequestId,
    amount: input.amount,
    method: input.method,
    paid_at: input.paidAt,
    receipt_path: input.receiptPath ?? null,
    note: input.note ?? null,
    items,
  };
}
