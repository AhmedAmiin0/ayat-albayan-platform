import { renewalPricing } from '@ab/money';
import { isPackageEnded } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import { studentBalanceQuery } from '@/features/finance/subscriptions/api';
import type { RenewingStudent } from './RenewSubscriptionButton.types';

export function useRenewSubscriptionButton(student: RenewingStudent) {
  const { data, isPending } = useQuery(studentBalanceQuery(student.id));
  const [isOpen, setOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const last = data?.current;
  return {
    /** Package-ended, or a package to renew from (ANY time). */
    offered: isPackageEnded(student.status) || Boolean(last),
    isPending,
    initial: renewalPricing(last),
    isOpen,
    open: () => setOpen(true),
    close: () => setOpen(false),
    saved: () => {
      setOpen(false);
      setToast(t.subscriptions.saved);
    },
    toast,
    dismiss: () => setToast(null),
  };
}
