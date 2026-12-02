import {
  DURATIONS,
  type PackageSize,
  type PaymentKind,
  type PaymentMethod,
  type PayoutStatus,
} from '@ab/catalog';
import type { Json } from '@ab/db';
import { z } from 'zod';
import { ar } from '@/common/infra/i18n/server-text';
import { riyadhStamp, safeText, type Cell } from './csv';

// Payments and payouts CSV rows (R-RPT-03, R-TCH-04). Money as numbers, in the row's currency.

const { students: S, payments: P, payouts: Y, subscriptions: SUB, exports: X } = ar;

interface PaymentIn {
  paid_at: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  note: string | null;
  kind: PaymentKind;
  original_amount: number | null;
  original_currency: string | null;
  subscription: {
    package: PackageSize | null;
    lessons_total: number;
    student: { code: string | null; name: string } | null;
  } | null;
}

const paymentHeader = (): Cell[] => [
  P.paidAt, S.code, S.name, SUB.package, SUB.lessonsTotal, ar.finance.kind,
  P.amount, P.currency, P.method, ar.finance.originalAmount, P.note,
];

const packageCell = (pkg: PackageSize | null): Cell => (pkg ? ar.enums.packageSize[pkg] : '');
const originalCell = (p: PaymentIn): Cell =>
  p.original_amount === null ? '' : `${p.original_amount} ${p.original_currency ?? ''}`;
/** A refund is money back: negative in the file, so a column sum is the net. */
const signedAmount = (p: PaymentIn): number => (p.kind === 'refund' ? -p.amount : p.amount);

type Subscription = NonNullable<PaymentIn['subscription']>;

const studentCells = (st: Subscription['student']): Cell[] =>
  st ? [st.code ?? '', safeText(st.name)] : ['', ''];

const subscriptionCells = (sub: PaymentIn['subscription']): Cell[] =>
  sub
    ? [...studentCells(sub.student), packageCell(sub.package), sub.lessons_total]
    : ['', '', '', ''];

const paymentRow = (p: PaymentIn): Cell[] => [
  riyadhStamp(p.paid_at),
  ...subscriptionCells(p.subscription),
  ar.enums.paymentKind[p.kind],
  signedAmount(p),
  p.currency,
  ar.enums.paymentMethod[p.method],
  originalCell(p),
  safeText(p.note),
];

export function paymentRows(rows: readonly PaymentIn[]): Cell[][] {
  return [paymentHeader(), ...rows.map(paymentRow)];
}

export interface PayoutIn {
  month: string;
  lessons_count: number;
  amount: number;
  currency: string;
  status: PayoutStatus;
  paid_at: string | null;
  breakdown: Json;
  teacher: { display_name_ar: string } | null;
}

interface Line {
  /** Minutes: 30/45/60/90 or a pro-rated length (pay-rule.ts). */
  duration: number;
  lessons: number;
  rate: number | null;
  amount: number;
}

const BREAKDOWN = z.object({ lines: z.array(z.unknown()) });
const LINE = z.object({
  duration: z.number().positive(),
  lessons: z.number(),
  rate: z.number().nullable().catch(null),
  amount: z.number(),
});

/**
 * breakdown.lines as B3 writes them (PayoutLine[]); anything malformed is skipped, never guessed.
 */
export function payoutLines(breakdown: Json): Line[] {
  const parsed = BREAKDOWN.safeParse(breakdown);
  if (!parsed.success) return [];
  return parsed.data.lines.flatMap((l) => {
    const line = LINE.safeParse(l);
    return line.success ? [line.data] : [];
  });
}

const payoutHeader = (): Cell[] => [
  Y.teacher, Y.month, S.status, SUB.duration, Y.lessons, Y.rate, Y.amount, P.currency, P.paidAt,
];

/** One total row per teacher (by name), then one row per breakdown line. */
export function payoutRows(rows: readonly PayoutIn[]): Cell[][] {
  const sorted = [...rows].sort((a, b) => (a.teacher?.display_name_ar ?? '').localeCompare(b.teacher?.display_name_ar ?? '', 'ar'));
  return [
    payoutHeader(),
    ...sorted.flatMap((p) => {
      const status = ar.enums.payoutStatus[p.status];
      const lead: Cell[] = [safeText(p.teacher?.display_name_ar), p.month.slice(0, 7), status];
      const total: Cell[] = [...lead, X.total, p.lessons_count, '', p.amount, p.currency, riyadhStamp(p.paid_at)];
      const lines = payoutLines(p.breakdown).map((l): Cell[] => [
        ...lead,
        durationText(l.duration),
        l.lessons,
        l.rate,
        l.amount,
        p.currency,
        '',
      ]);
      return [total, ...lines];
    }),
  ];
}

function durationText(minutes: number): string {
  const standard = DURATIONS.find((d) => d === minutes);
  return standard === undefined ? ar.earnings.minutes.replace('{count}', String(minutes)) : ar.enums.duration[standard];
}
