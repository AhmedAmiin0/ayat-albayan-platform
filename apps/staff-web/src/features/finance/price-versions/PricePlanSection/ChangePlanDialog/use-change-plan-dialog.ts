import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { priceVersionCalls, versionsQuery } from '@/features/finance/price-versions/api';
import { usePriceChange } from '@/features/finance/price-versions/use-price-change';
import { versionOptions } from './change-plan.helpers';
import type { ChangePlanDialogProps } from './ChangePlanDialog.types';

/** Opens on the newest version; the student's own version cannot be picked again. */
export function useChangePlanDialog({ studentId, plan, onChanged }: ChangePlanDialogProps) {
  const versions = useQuery(versionsQuery());
  const [picked, setPicked] = useState<string | null>(null);
  const refresh = usePriceChange();
  const change = useMutation({
    mutationFn: (priceListId: string) => priceVersionCalls.changePlan({ studentId, priceListId }),
    onSuccess: async (next) => {
      await refresh();
      onChanged(next);
    },
  });
  const choice = picked ?? plan.current.id;
  const same = choice === plan.pinned?.id;
  return {
    options: versionOptions(versions.data, plan),
    choice,
    same,
    blocked: same || change.isPending || !versions.isSuccess,
    busy: change.isPending,
    failed: change.isError,
    pick: setPicked,
    submit: () => change.mutate(choice),
  };
}
