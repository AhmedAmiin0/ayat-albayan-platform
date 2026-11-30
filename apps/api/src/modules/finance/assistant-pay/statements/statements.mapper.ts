import type { Json, Tables } from '@ab/db';
import {
  isCommissionKind,
  statementLineKindSchema,
  type AssistantStatementLineView,
  type AssistantStatementView,
  type CurrencyTotals,
  type StatementLineKind,
} from '@ab/money';
import { z } from 'zod';
import { studentLabel } from '@/common/db/student-label';
import { reasonText } from '@/modules/finance/assistant-pay/shared/reasons';

interface LineRow {
  kind: string;
  amount: number;
  currency: string;
  commission: { kind: string; student: { code: string | null; name: string } | null } | null;
  /**
   * kind 'reversal': a voided commission taken back (the wallet counts it); 'manual': the admin's
   * +/-.
   */
  adjustment: { kind: string; reason: string } | null;
}
export type StatementRow = Tables<'assistant_statements'> & {
  assistant: { id: string; full_name: string } | null;
  lines: LineRow[];
};

/** assistant_statements.lines + the names a statement shows, in one read. */
export const STATEMENT_SELECT =
  '*, assistant:profiles!assistant_id(id, full_name), lines:assistant_statement_lines(kind, amount, currency, commission:assistant_commissions(kind, student:students(code, name)), adjustment:assistant_adjustments(kind, reason))';

const RANK = z
  .record(statementLineKindSchema, z.number())
  .readonly()
  .decode({ salary: 0, commission: 1, adjustment: 2 });
const isKind = (k: string): k is StatementLineKind => statementLineKindSchema.validate(k);
const amount = z.number().catch(0);
const currencyTotals = z.object({
  salary: amount,
  commissions: amount,
  adjustments: amount,
  total: amount,
});
const totalsByCurrency = z.record(z.string(), z.unknown());

const totalsEntry = ([currency, t]: [string, unknown]): [string, CurrencyTotals][] => {
  const parsed = currencyTotals.safeParse(t);
  return parsed.success ? [[currency, parsed.data]] : [];
};

/**
 * The frozen totals ({currency: {salary, commissions, adjustments, total}}); anything else reads
 * empty.
 */
export function readTotals(v: Json): Record<string, CurrencyTotals> {
  const parsed = totalsByCurrency.safeParse(v);
  if (!parsed.success) return {};
  return Object.fromEntries(Object.entries(parsed.data).flatMap(totalsEntry));
}

const lineStudent = (l: LineRow): AssistantStatementLineView['student'] => {
  const student = l.commission?.student;
  return student ? studentLabel(student) : null;
};

const lineCommissionKind = (l: LineRow): AssistantStatementLineView['commission_kind'] => {
  const kind = l.commission?.kind;
  return kind !== undefined && isCommissionKind(kind) ? kind : null;
};

const studentName = (l: LineRow): string => l.commission?.student?.name ?? '';

/**
 * A whitelist of columns: the receipt path, the actors' ids and the row's links never leave. A
 * reason code of the database becomes text.
 */
function toLine(l: LineRow & { kind: StatementLineKind }): AssistantStatementLineView {
  return {
    kind: l.kind,
    amount: l.amount,
    currency: l.currency,
    student: lineStudent(l),
    reason: reasonText(l.adjustment?.reason ?? null),
    commission_kind: lineCommissionKind(l),
  };
}

export function toStatementView(row: StatementRow): AssistantStatementView {
  const lines = row.lines
    .flatMap((l) => (isKind(l.kind) ? [{ ...l, kind: l.kind }] : []))
    .sort(
      (a, b) => RANK[a.kind] - RANK[b.kind] || studentName(a).localeCompare(studentName(b), 'ar'),
    )
    .map(toLine);
  return {
    id: row.id,
    assistant: { id: row.assistant_id, name: row.assistant?.full_name ?? '' },
    month: row.month,
    status: row.status,
    totals: readTotals(row.totals),
    lines,
    approved_at: row.approved_at,
    paid_at: row.paid_at,
    method: row.method,
    note: row.note,
    has_receipt: row.receipt_path !== null,
  };
}
