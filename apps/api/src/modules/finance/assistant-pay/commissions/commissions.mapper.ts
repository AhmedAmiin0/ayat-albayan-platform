import type { Tables } from '@ab/db';
import { isCommissionKind, type AssistantCommissionView } from '@ab/money';
import { studentLabel } from '@/common/db/student-label';
import { reasonText } from '@/modules/finance/assistant-pay/shared/reasons';

export type CommissionRow = Tables<'assistant_commissions'> & {
  assistant: { id: string; full_name: string } | null;
  student: { id: string; code: string | null; name: string } | null;
};

export const COMMISSION_SELECT =
  '*, assistant:profiles!assistant_id(id, full_name), student:students!student_id(id, code, name)';

export function toCommissionView(row: CommissionRow): AssistantCommissionView {
  return {
    id: row.id,
    assistant: { id: row.assistant_id, name: row.assistant?.full_name ?? '' },
    student: { id: row.student_id, ...studentLabel(row.student) },
    subscription_id: row.subscription_id,
    // A check constraint keeps it 'first' | 'renewal'; an unknown value reads as the older 'first'.
    kind: isCommissionKind(row.kind) ? row.kind : 'first',
    share_percent: row.share_percent,
    type: row.commission_type,
    rate: row.rate,
    base_amount: row.base_amount,
    base_currency: row.base_currency,
    amount: row.amount,
    currency: row.currency,
    earned_at: row.earned_at,
    status: row.status,
    void_reason: reasonText(row.void_reason),
    voided_at: row.voided_at,
    statement_id: row.statement_id,
  };
}
