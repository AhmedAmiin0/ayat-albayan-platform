import type { ThreadStudentView } from '@ab/shared';
import { packageProgress } from '@ab/money';
import { t } from '@ab/mobile-kit';
import { childChip } from '@/inbox/subscription/subscription-words';

/** The folded line: the name, the payment word when it needs the admin, the lessons left. */
export function foldedLine({ name, subscription: sub }: ThreadStudentView): string {
  const pay = childChip(sub)?.label;
  const left =
    sub === null || sub.status === 'expired'
      ? undefined
      : packageProgress(sub.lessons_used, sub.lessons_total, { forms: t.subscriptions.progress })
          .remainingLabel;
  return [name, pay, left].filter(Boolean).join(' · ');
}
