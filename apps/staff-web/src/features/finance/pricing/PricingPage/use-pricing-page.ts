import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { INITIAL_SELECTION, quoteQuery, type Selection } from '@/features/finance/pricing/api';
import { useDebounced } from '@/features/finance/pricing/use-debounced';

/** The choice lives above the tabs, so the plans tab lists prices for the same country. */
export function usePricingPage() {
  const [sel, setSel] = useState<Selection>(INITIAL_SELECTION);
  const asked = useDebounced(sel);
  const quote = useQuery(quoteQuery(asked));
  return {
    sel,
    asked,
    quote,
    // Until the debounce settles and the new quote arrives, the card shows the previous choice.
    stale: sel !== asked || quote.isPlaceholderData,
    onChange: (patch: Partial<Selection>) => setSel((s) => ({ ...s, ...patch })),
  };
}
