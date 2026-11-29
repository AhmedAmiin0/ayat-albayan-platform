import { cancelOffered } from '@ab/money';
import { useState } from 'react';
import { payByCardOffered } from '@/features/sales/sales-money/payment-link/pay-by-card';
import type { PackageActionsProps } from './PackageActions.types';

export function usePackageActions({ sub, own }: PackageActionsProps) {
  const [cancelling, setCancelling] = useState(false);
  return {
    cancelling,
    canCancel: own && cancelOffered(sub),
    canLink: own && payByCardOffered(sub),
    ask: () => setCancelling(true),
    stop: () => setCancelling(false),
  };
}
