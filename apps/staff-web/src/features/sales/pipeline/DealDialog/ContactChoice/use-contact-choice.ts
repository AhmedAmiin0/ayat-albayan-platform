import { crmDealContactsQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useDebounced } from '@/features/finance/pricing';
import { dealCalls } from '@/features/sales/pipeline/api';
import { contactOptions } from '@/features/sales/pipeline/DealDialog/deal-dialog.helpers';

const WAIT_MS = 250;

/** The search box, debounced, and the contacts the viewer may see for it. */
export function useContactChoice() {
  const [search, setSearch] = useState('');
  const q = useDebounced(search.trim(), WAIT_MS);
  const found = useQuery(crmDealContactsQuery(dealCalls, q));
  const options = contactOptions(found.data?.items ?? []);
  return {
    name: useId(),
    search,
    setSearch,
    options,
    none: found.isSuccess && options.length === 0,
  };
}
