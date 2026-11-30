import { owesMore } from '@ab/money';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { studentBalanceQuery } from '@/features/finance/subscriptions/api';
import type { BalanceCardView, BalanceDialogKind } from './BalanceCard.types';

export function useBalanceCard(studentId: string): BalanceCardView {
  const balance = useQuery(studentBalanceQuery(studentId));
  const [dialog, setDialog] = useState<BalanceDialogKind | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const done = (message: string) => {
    setDialog(null);
    setToast(message);
  };
  const view = balance.data;
  const current = view?.current ?? null;
  return {
    isError: balance.isError,
    view,
    current,
    owes: current !== null && owesMore(current),
    dialog,
    open: setDialog,
    toast,
    dismissToast: () => setToast(null),
    saved: (message: string) => () => done(message),
    done,
  };
}
