import type { Enums, Tables } from '@ab/db';
import type { MyPaymentRow, MyStudentRow } from '@ab/money';
import { studentIdLabel, studentLabel } from '@/common/db/student-label';

/** v_assistant_students, the columns the assistant's own list uses. */
export interface MyStudentSource {
  student_id: string | null;
  code: string | null;
  name: string | null;
  brought_at: string | null;
  first_subscription_paid: boolean | null;
  commission_id: string | null;
  commission_status: Enums<'assistant_commission_status'> | null;
  commission_amount: number | null;
  commission_currency: string | null;
  commission_earned_at: string | null;
  renewal_commission_count: number | null;
}

export const MY_STUDENT_COLUMNS =
  'student_id, code, name, brought_at, first_subscription_paid, commission_id, commission_status, commission_amount, commission_currency, commission_earned_at, renewal_commission_count';

/**
 * A whitelist: no price, no subscription; of the guardian the phone only (from
 * `phones` by student id). Only whether the first subscription is paid, and the commission.
 */
const commissionOf = (r: MyStudentSource): MyStudentRow['commission'] => {
  const { commission_status: status, commission_currency: currency } = r;
  const earnedAt = r.commission_earned_at;
  const whole = r.commission_id && status && currency && earnedAt;
  return whole
    ? { amount: Number(r.commission_amount), currency, status, earned_at: earnedAt }
    : null;
};

const guardianPhone = (phones: ReadonlyMap<string, string>, id: string): string | null =>
  phones.get(id) || null;

export function toMyStudent(
  r: MyStudentSource,
  phones: ReadonlyMap<string, string> = new Map(),
): MyStudentRow | null {
  if (!r.student_id || !r.brought_at) return null;
  return {
    id: r.student_id,
    ...studentLabel(r),
    brought_at: r.brought_at,
    guardian_phone: guardianPhone(phones, r.student_id),
    first_subscription_paid: r.first_subscription_paid === true,
    commission: commissionOf(r),
    renewal_commissions: r.renewal_commission_count ?? 0,
  };
}

export type MyPaymentSource = Pick<
  Tables<'payments'>,
  'id' | 'kind' | 'amount' | 'currency' | 'method' | 'paid_at' | 'note'
> & {
  subscription: { student: { id: string; code: string | null; name: string } | null } | null;
};

/** What the payment's select asks for: never the subscription's price, fx or notes. */
export const MY_PAYMENT_SELECT =
  'id, kind, amount, currency, method, paid_at, note, subscription:subscriptions(student:students(id, code, name))';

export function toMyPayment(r: MyPaymentSource): MyPaymentRow {
  return {
    id: r.id,
    student: studentIdLabel(r.subscription?.student),
    kind: r.kind,
    amount: r.amount,
    currency: r.currency,
    method: r.method,
    paid_at: r.paid_at,
    note: r.note,
  };
}
