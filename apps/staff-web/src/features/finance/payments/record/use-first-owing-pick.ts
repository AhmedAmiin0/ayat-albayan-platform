import { dueOf } from '@ab/money';
import { useEffect } from 'react';
import type { SubscriptionView } from '@/features/finance/subscriptions';

interface FirstOwingPick {
  open: SubscriptionView[];
  picked: SubscriptionView | null;
  onPick: (s: SubscriptionView | null) => void;
}

/** With nothing picked yet, picks the first package that still owes, else the first one. */
export function useFirstOwingPick({ open, picked, onPick }: FirstOwingPick) {
  useEffect(() => {
    if (picked || open.length === 0) return;
    onPick(open.find((s) => dueOf(s, s.paid) > 0) ?? open[0] ?? null);
  }, [open, picked, onPick]);
}
