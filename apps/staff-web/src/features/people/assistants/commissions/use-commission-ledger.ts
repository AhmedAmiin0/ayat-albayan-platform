import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { sumByCurrency } from '@ab/core';
import { commissionsQuery, type AssistantCommissionView } from '@/features/people/assistants/api';
import type { Filter } from '@/features/people/assistants/students/FilterBar';
import { commissionColumns } from './commission-columns';

export function useCommissionLedger(assistantId: string, canWrite: boolean) {
  const [filter, setFilter] = useState<Filter<'earned' | 'voided'>>({
    assistantId,
    month: '',
    status: '',
  });
  const list = useQuery(
    commissionsQuery({ ...filter, assistantId: assistantId || filter.assistantId }),
  );
  const [voiding, setVoiding] = useState<AssistantCommissionView | null>(null);
  const columns = commissionColumns({ canWrite, onVoid: setVoiding });
  const rows = list.data ?? [];
  // Voided commissions are history: the total counts what is still earned.
  const totals = sumByCurrency(rows, (r) => r.status === 'earned');
  const empty = list.isSuccess && rows.length === 0;
  return { filter, setFilter, list, voiding, setVoiding, columns, rows, totals, empty };
}
