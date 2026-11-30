import type { PaymentKind, PaymentMethod, PayoutStatus } from '@ab/catalog';
import {
  walletState,
  WALLET_VOID_REASONS,
  type AssistantCommissionStatus,
  type MyCommissionRow,
  type WalletState,
  type WalletVoidReason,
} from '@ab/money';
import { studentLabel } from '@/common/db/student-label';

/** A commission row as selected; never the price, the base amount or the actors. */
export const MY_COMMISSION_SELECT =
  'id, kind, share_percent, amount, currency, earned_at, status, void_reason, student:students(code, name), statement:assistant_statements(status, month), subscription:subscriptions(payments(method, kind, paid_at))';

interface PaymentFact {
  method: PaymentMethod;
  kind: PaymentKind;
  paid_at: string;
}

export interface MyCommissionSource {
  id: string;
  kind: string;
  /** Postgres numeric: PostgREST may send it as a string. */
  share_percent: number | string;
  amount: number | string;
  currency: string;
  earned_at: string;
  status: AssistantCommissionStatus;
  void_reason: string | null;
  student: { code: string | null; name: string } | null;
  statement: { status: PayoutStatus; month: string } | null;
  /** Null once the package is gone (a voided row may have lost it). */
  subscription: { payments: PaymentFact[] } | null;
}

/**
 * How the package was paid: the payment that completed it, i.e. the latest payment (never a refund)
 * paid at or before earned_at (= subscription_full_at, the paid_at of that payment). Null when
 * there is none.
 */
const paidBy =
  (at: number) =>
  (p: PaymentFact): boolean =>
    p.kind === 'payment' && Date.parse(p.paid_at) <= at;

const later = (best: PaymentFact, p: PaymentFact): PaymentFact =>
  Date.parse(p.paid_at) >= Date.parse(best.paid_at) ? p : best;

export function paidVia(earnedAt: string, payments: readonly PaymentFact[]): PaymentMethod | null {
  const [first, ...rest] = payments.filter(paidBy(Date.parse(earnedAt)));
  return first === undefined ? null : rest.reduce(later, first).method;
}

/** Only database-written codes pass; an admin-typed reason never leaves (migration 271). */
const voidCode = (reason: string | null): WalletVoidReason | null =>
  WALLET_VOID_REASONS.find((c) => c === reason) ?? null;

const SHOWS_MONTH = new Set<WalletState>(['in_statement', 'paid']);

const statementMonth = (state: WalletState, r: MyCommissionSource): string | null =>
  SHOWS_MONTH.has(state) ? (r.statement?.month ?? null) : null;

const voidReason = (state: WalletState, r: MyCommissionSource): WalletVoidReason | null =>
  state === 'voided' ? voidCode(r.void_reason) : null;

const commissionKind = (kind: string): MyCommissionRow['kind'] =>
  kind === 'renewal' ? 'renewal' : 'first';

export function toMyCommission(r: MyCommissionSource): MyCommissionRow {
  const state = walletState(r.status, r.statement?.status ?? null);
  return {
    id: r.id,
    student: studentLabel(r.student),
    kind: commissionKind(r.kind),
    share_percent: Number(r.share_percent),
    amount: Number(r.amount),
    currency: r.currency,
    earned_at: r.earned_at,
    method: paidVia(r.earned_at, r.subscription?.payments ?? []),
    state,
    statement_month: statementMonth(state, r),
    void_reason: voidReason(state, r),
  };
}
