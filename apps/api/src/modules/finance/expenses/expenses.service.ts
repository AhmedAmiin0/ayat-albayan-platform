import { sameStoredObject } from '@ab/shared';
import type { ExpenseCreate, ExpenseUpdate, ExpenseView } from '@ab/money';
import { Injectable } from '@nestjs/common';
import { AuditService } from '@/common/audit/audit.service';
import { conflict, notFound } from '@/common/http/errors';
import { expenseInsert, expensePatch } from './expense.write';
import { ExpenseReceipts } from './expense-receipts';
import { ExpensesRepo, toExpenseView, type ExpenseRow } from './expenses.repo';

/** Expense writes (R-RPT-02, E4), each audited; the receipt path is checked before it is stored. */
@Injectable()
export class ExpensesService {
  constructor(
    private readonly expenses: ExpensesRepo,
    private readonly audit: AuditService,
    readonly receipts: ExpenseReceipts,
  ) {}

  /** A retry of the same form (clientRequestId) returns the expense it already recorded. */
  async create(input: ExpenseCreate, actorId: string): Promise<ExpenseView> {
    const replay = await this.replay(input.clientRequestId, actorId);
    if (replay) return toExpenseView(replay);
    if (input.receiptPath) await this.receipts.check(input.receiptPath);
    const row = await this.expenses.insert(expenseInsert(input, actorId));
    // Lost the race to a retry of the same form: that one recorded it.
    if (!row) return toExpenseView(await this.replayOrFail(input.clientRequestId, actorId));
    await this.audit.record({
      actorId,
      entity: 'expenses',
      entityId: row.id,
      action: 'create',
      after: row,
    });
    return toExpenseView(row);
  }

  /** Someone else's form id is never replayed to this admin (409 client_request_reused). */
  private async replay(requestId: string | undefined, actorId: string): Promise<ExpenseRow | null> {
    const row = requestId ? await this.expenses.byRequest(requestId) : null;
    if (row && row.created_by !== actorId) throw conflict('client_request_reused');
    return row;
  }

  private async replayOrFail(requestId: string | undefined, actorId: string): Promise<ExpenseRow> {
    const row = await this.replay(requestId, actorId);
    if (!row) throw notFound('expense_not_found');
    return row;
  }

  async update(id: string, sent: Partial<ExpenseUpdate>, actorId: string): Promise<ExpenseView> {
    const before = await this.row(id);
    const own = sameStoredObject(before.receipt_path, sent.receiptPath); // moved: docs/45 §6
    const patch = own ? { ...sent, receiptPath: before.receipt_path } : sent;
    if (patch.receiptPath) await this.receipts.check(patch.receiptPath);
    const write = expensePatch(patch);
    const after = Object.keys(write).length > 0 ? await this.expenses.update(id, write) : before;
    await this.audit.record({
      actorId,
      entity: 'expenses',
      entityId: id,
      action: 'update',
      before,
      after,
    });
    return toExpenseView(after);
  }

  async remove(id: string, actorId: string): Promise<void> {
    const before = await this.row(id);
    await this.expenses.remove(id);
    await this.audit.record({
      actorId,
      entity: 'expenses',
      entityId: id,
      action: 'delete',
      before,
    });
  }

  async receipt(id: string) {
    return this.receipts.download((await this.row(id)).receipt_path);
  }

  private async row(id: string): Promise<ExpenseRow> {
    const row = await this.expenses.get(id);
    if (!row) throw notFound('expense_not_found');
    return row;
  }
}
