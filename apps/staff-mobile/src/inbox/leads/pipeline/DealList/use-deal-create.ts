import { useRef, useState } from 'react';
import { Platform } from 'react-native';
import { t } from '@ab/mobile-kit';
import { useLater } from '@/core/lib/later';
import { dealSavedText } from '@/inbox/leads/pipeline/deal-words';

/** iOS presents one sheet at a time: the notice shows once the new-deal sheet has slid away. */
const AFTER_SHEET_MS = Platform.OS === 'ios' ? 350 : 0;

/**
 * The new-deal sheet: open, close, and after a save it closes first, then says so. A save may
 * answer after its sheet was closed and another opened: it closes only its own opening, and a
 * refusal whose sheet is gone is said under the list.
 */
export function useDealCreate(say: (text: string) => void) {
  const later = useLater(AFTER_SHEET_MS);
  const [opening, setOpening] = useState<number | null>(null);
  const opened = useRef(0);
  const openOn = useRef<number | null>(null);
  const show = (n: number | null) => {
    openOn.current = n;
    setOpening(n);
  };
  return {
    creating: opening !== null,
    opening: opening ?? 0,
    openCreate: () => {
      opened.current += 1;
      show(opened.current);
    },
    closeCreate: () => show(null),
    saved: (n: number, title: string) => {
      if (openOn.current === n) show(null);
      later(() => say(dealSavedText(title)));
    },
    failed: (n: number) => {
      if (openOn.current !== n) say(t.crm.pipeline.deals.failed);
    },
  };
}
