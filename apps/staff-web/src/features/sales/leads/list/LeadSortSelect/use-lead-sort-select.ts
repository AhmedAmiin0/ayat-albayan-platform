import { leadSortFromValue, leadSortValue } from '@ab/client-core';
import { useId, type ChangeEvent } from 'react';
import { leadSortChoices } from '@/features/sales/leads/list/lead-sort';
import type { LeadSortSelectProps } from './LeadSortSelect.types';

export function useLeadSortSelect({ sort, onSort }: LeadSortSelectProps) {
  const id = useId();
  const onChange = (event: ChangeEvent<HTMLSelectElement>) =>
    onSort({ sort: undefined, dir: undefined, ...leadSortFromValue(event.target.value) });
  return { id, value: leadSortValue(sort), choices: leadSortChoices(), onChange };
}
