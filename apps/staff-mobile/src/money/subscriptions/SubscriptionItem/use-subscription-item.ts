import {
  countsForMoney,
  isCancelled,
  owesMore,
  packageProgress,
  type SubscriptionView,
} from '@ab/money';
import { pushInTab } from '@/core/nav/back-within';
import { useTabOpen } from '@/core/auth/use-tab-open';
import { useCanPay } from '@/money/shared/use-can-pay';
import { t } from '@ab/mobile-kit';
import type { SubscriptionItemProps } from './SubscriptionItem.types';

/** Matches the web's renewal highlight at the alert threshold. */
function subscriptionProgress(sub: SubscriptionView, threshold?: number) {
  const { lessons_used, lessons_total } = sub.balance;
  return packageProgress(lessons_used, lessons_total, {
    forms: t.subscriptions.progress,
    ...(threshold === undefined ? {} : { threshold }),
  });
}

const RESTING = new Set<SubscriptionView['status']>(['paused', 'trial']);

/** The remaining line: a dash once cancelled, the renewal note while due. */
function remainingText(gone: boolean, due: boolean, remaining: string) {
  if (gone) return '—';
  return due ? `${remaining} · ${t.mobileMoney.renewalDue}` : remaining;
}

/** Pay while not fully paid, cancel while nothing is paid; a cancelled package has no action. */
export function useSubscriptionItem({ sub, threshold }: SubscriptionItemProps) {
  const toStudents = useTabOpen('students');
  const canPay = useCanPay();
  const progress = subscriptionProgress(sub, threshold);
  const gone = isCancelled(sub);
  const due = !gone && progress.tone === 'act' && !RESTING.has(sub.status);
  const partial = countsForMoney(sub) && owesMore(sub);
  return {
    due,
    partial,
    pay: partial && canPay,
    remaining: remainingText(gone, due, progress.remainingLabel),
    open: toStudents ? () => pushInTab(`/students/${sub.student.id}`) : undefined,
  };
}
