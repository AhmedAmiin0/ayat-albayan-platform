import { t } from '@ab/web-kit';
import { fill, isolated, useOpening } from '@/features/sales/pipeline/api';
import type { DealAdding, DealToast } from './DealPipeline.types';

const INFO = { tone: 'info', stage: null } as const;

/**
 * The new deal dialog. A save may answer after its dialog was closed and another opened: the
 * answer closes only its own opening, and one whose dialog is gone is said in the toast.
 */
export function useDealAdding(say: (toast: DealToast) => void) {
  const open = useOpening<{ stage: string | null }>();
  const adding: DealAdding | null = open.value === null ? null : { ...open.value, n: open.n };
  return {
    adding,
    open: (stage: string | null) => open.show({ stage }),
    close: () => open.show(null),
    saved: (n: number, title: string) => {
      if (open.isOpen(n)) open.show(null);
      say({ message: fill(t.crm.pipeline.deals.saved, { title: isolated(title) }), ...INFO });
    },
    failed: (n: number, text: string) => {
      if (!open.isOpen(n)) say({ message: text, tone: 'error', stage: null });
    },
  };
}
