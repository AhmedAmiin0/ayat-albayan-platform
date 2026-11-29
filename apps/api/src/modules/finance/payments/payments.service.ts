import type { TablesUpdate } from '@ab/db';
import type { PaymentWrite } from '@ab/shared';
import type { PaymentAttachmentView, PaymentsPage, PaymentUpdate, PaymentView } from '@ab/money';
import { Injectable } from '@nestjs/common';
import { notFound } from '@/common/http/errors';
import { MoneyWrites } from '@/modules/finance/subscriptions/money/money-writes';
import { toPaymentInsert, toPaymentView } from './payments.mapper';
import { PaymentsRepo, type PaymentFilter, type PaymentRow } from './payments.repo';
import { PaymentInputs } from './payment-inputs';
import { notCancelled, precheckPayment, type Prechecked } from './payment-precheck';
import { amountChange, writePayment } from './payment-amount-edit';
import { PaymentReceived, receivedOf } from './received/payment-received';

/**
 * Admin-recorded transfers and refunds (R-PAY-01, R-MOB-02). Every write is audited, then package
 * statuses and alerts are recomputed: a full payment turns an unpaid package active.
 */
@Injectable()
export class PaymentsService {
  constructor(
    private readonly payments: PaymentsRepo,
    private readonly inputs: PaymentInputs,
    private readonly writes: MoneyWrites,
    private readonly received: PaymentReceived,
  ) {}

  /** P1 plus the filter's totals per currency (net of refunds). */
  async list(f: PaymentFilter): Promise<PaymentsPage> {
    const [page, totals] = await Promise.all([this.payments.list(f), this.payments.totals(f)]);
    return { ...page, items: await this.views(page.items), totals };
  }

  async get(id: string): Promise<PaymentView> {
    const [view] = await this.views([await this.row(id)]);
    return found(view);
  }

  /** A retry with the same clientRequestId returns that payment and re-runs follow-ups. */
  async create(input: PaymentWrite, actorId: string): Promise<PaymentView> {
    const replay = await this.replayOf(input.clientRequestId);
    if (replay) return this.replayed(replay, input, actorId);
    const sub = await this.receipts.subscription(input.subscriptionId);
    const deps = { payments: this.payments, inputs: this.inputs };
    let checked: Prechecked;
    try {
      checked = await precheckPayment(deps, { input, sub });
    } catch (e) {
      const raced = await this.raced(input, actorId); // a racing send may have booked it: replay
      if (raced) return raced;
      throw e;
    }
    const { files, converted } = checked;
    const booked = { subscriptionId: sub.id, converted, actorId };
    const row = await this.payments.insert(toPaymentInsert(input, booked));
    if (!row) return found(await this.raced(input, actorId));
    await this.files.saveBooked(row.id, files, actorId); // never throws, so no follow-up drops them
    await this.writes.done({ actorId, entity: 'payments', entityId: row.id, action: 'create', after: row }, sub.student_id);
    this.received.fire({ payment: receivedOf(row), recorderId: actorId }); // off the request path
    return this.get(row.id);
  }

  async update(id: string, sent: Partial<PaymentUpdate>, actorId: string): Promise<PaymentView> {
    const before = notCancelled(await this.row(id));
    const patch = await this.files.checkPatch(before, sent);
    const amount = await amountChange(this.payments, before, patch);
    const write: TablesUpdate<'payments'> = {};
    if (patch.method !== undefined) write.method = patch.method;
    if (patch.paidAt !== undefined) write.paid_at = patch.paidAt;
    if (patch.receiptPath !== undefined) write.receipt_path = patch.receiptPath;
    if (patch.note !== undefined) write.note = patch.note;
    const after = await writePayment(this.payments, before, { amount, write });
    const audit = { actorId, entity: 'payments', entityId: id, action: 'update', before, after };
    await this.writes.done(audit, studentOf(before));
    return this.get(id);
  }

  async remove(id: string, actorId: string): Promise<void> {
    const before = notCancelled(await this.row(id));
    await this.payments.remove(id);
    await this.writes.done({ actorId, entity: 'payments', entityId: id, action: 'delete', before }, studentOf(before));
  }

  /** The legacy receipt first, then the files, each signed for 1 hour. */
  async attachments(id: string): Promise<PaymentAttachmentView[]> {
    return this.files.attachments.views(await this.row(id));
  }

  /** P7: the receipt, or the booking invoice it was recorded from. */
  async receipt(id: string) {
    return this.inputs.receipt(await this.row(id));
  }

  /** A replay re-runs the follow-ups first, then saves (best effort) the files a failure lost. */
  private async replayed(
    view: PaymentView,
    input: PaymentWrite,
    actorId: string,
  ): Promise<PaymentView> {
    const row = await this.row(view.id);
    this.received.fire({ payment: receivedOf(row), recorderId: actorId }); // lost before? once
    const audit = { actorId, entity: 'payments', entityId: row.id, action: 'create', after: row };
    await this.writes.replayed(audit, studentOf(row));
    await this.files.saveLate(row, input, actorId);
    return view;
  }

  /** Another send of the form booked it (it won the insert race, or a check refused just after). */
  private async raced(input: PaymentWrite, actorId: string): Promise<PaymentView | null> {
    const raced = await this.replayOf(input.clientRequestId);
    return raced ? this.replayed(raced, input, actorId) : null;
  }

  private get receipts() {
    return this.inputs.files.receipts;
  }

  private get files() {
    return this.inputs.files;
  }

  private async replayOf(clientRequestId: string): Promise<PaymentView | null> {
    const row = await this.payments.byRequest(clientRequestId);
    return row ? this.get(row.id) : null;
  }

  private async row(id: string): Promise<PaymentRow> {
    return found(await this.payments.get(id));
  }

  private async views(rows: readonly PaymentRow[]): Promise<PaymentView[]> {
    const recorders = await this.payments.recorders(rows.map((r) => r.recorded_by));
    return rows.map((r) => toPaymentView(r, recorders));
  }
}

const studentOf = (row: PaymentRow): string | null => row.subscription?.student_id ?? null;

const found = <T>(value: T | null | undefined): T => {
  if (!value) throw notFound('payment_not_found');
  return value;
};
