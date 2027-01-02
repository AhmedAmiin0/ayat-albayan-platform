import { cancelOffered, isCancelled, owesMore } from '@ab/money';
import { useContext } from 'react';
import { t } from '@ab/web-kit';
import { CanPayContext } from './can-pay-context';
import type { PackageActionsProps } from './PackageActions.types';

export function usePackageActions({ sub, ...on }: PackageActionsProps) {
  const paused = sub.status === 'paused';
  const { onPause, onResume } = on;
  return {
    canPay: useContext(CanPayContext),
    // A stopped course owes its stored decision (owedFor), never price − paid.
    offers: {
      payment: owesMore(sub),
      refund: sub.paid > 0,
      pause: on.canPause && !isCancelled(sub),
      cancel: cancelOffered(sub),
    },
    pauseLabel: paused ? t.coursePause.resume : t.coursePause.action,
    pay: () => on.onPay(sub, 'payment'),
    refund: () => on.onPay(sub, 'refund'),
    pause: () => (paused ? onResume : onPause)(sub),
    cancel: () => on.onCancel(sub),
  };
}
