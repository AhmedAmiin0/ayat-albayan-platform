import { t } from '@ab/web-kit';
import { useRef, useState } from 'react';
import { fill, isolated } from '@/features/sales/pipeline/api';
import type { DealAdding, DealToast } from './DealPipeline.types';

/**
 * The new deal dialog. A save may answer after its dialog was closed and another opened: the
 * answer closes only its own opening, and one whose dialog is gone is said in the toast.
 */
export function useDealAdding(say: (toast: DealToast) => void) {
  const [adding, setAdding] = useState<DealAdding | null>(null);
  const opened = useRef(0);
  const openOn = useRef<number | null>(null);
  const show = (next: DealAdding | null) => {
    openOn.current = next?.n ?? null;
    setAdding(next);
  };
  return {
    adding,
    open: (stage: string | null) => {
      opened.current += 1;
      show({ stage, n: opened.current });
    },
    close: () => show(null),
    saved: (n: number, title: string) => {
      if (openOn.current === n) show(null);
      say({ message: fill(t.crm.pipeline.deals.saved, { title: isolated(title) }), ...INFO });
    },
    failed: (n: number, text: string) => {
      if (openOn.current !== n) say({ message: text, tone: 'error', stage: null });
    },
  };
}

const INFO = { tone: 'info', stage: null } as const;
