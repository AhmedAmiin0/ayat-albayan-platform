import { useQuery } from '@tanstack/react-query';
import { t } from '@ab/web-kit';
import { usedBeforeStateQuery } from '@/features/finance/subscriptions/api';
import { useEditUsedBefore } from '@/features/finance/subscriptions/used-before/use-edit-used-before';
import type { EditUsedBeforeDialogProps } from './EditUsedBeforeDialog.types';

/** Reads the server first; the max keeps one lesson per course day (usedBeforeEditMax). */
export function useEditUsedBeforeDialog({ subscriptionId, onSaved }: EditUsedBeforeDialogProps) {
  const state = useQuery(usedBeforeStateQuery(subscriptionId));
  const run = useEditUsedBefore({ subscriptionId, onSaved });
  return { state, run, blocked: state.data?.blocked ?? null, e: t.salesMoney.usedBeforeEdit };
}
