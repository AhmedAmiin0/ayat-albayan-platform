import type { TeacherPaymentView } from '@ab/money';
import { t } from '@ab/mobile-kit';
import { instantDay } from '@/core/lib/money/format';

const coversText = (p: TeacherPaymentView): string =>
  p.payout_id
    ? t.earnings.fromPayout
    : t.earnings.paymentSessions.replace('{count}', String(p.sessions));

const reasonText = (reason: string | null): string =>
  reason ? t.finance.voided.replace('{reason}', reason) : t.finance.voidedColumn;

/** A voided payment as it is heard and as it is read; null for one that counts. */
export const voidedText = (p: TeacherPaymentView) =>
  p.voided_at ? { heard: t.finance.voidedColumn, read: reasonText(p.void_reason) } : null;

/** Method, day, how many lessons it covered, and the note. */
export const detailText = (p: TeacherPaymentView, tz: string): string =>
  [t.enums.paymentMethod[p.method], instantDay(p.paid_at, tz), coversText(p), p.note]
    .filter(Boolean)
    .join(' · ');
