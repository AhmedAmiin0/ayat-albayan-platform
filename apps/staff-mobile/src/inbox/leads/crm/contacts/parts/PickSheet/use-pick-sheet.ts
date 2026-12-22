import { useState } from 'react';
import type { PickRead, PickSheetProps } from './PickSheet.types';

const NO_READ: PickRead = { state: 'done', onRetry: () => undefined };

/** What the sheet says about its read: loading, failed, or empty only once it is done. */
const readShown = (read: PickRead, none: boolean) => ({
  loading: read.state === 'loading',
  failed: read.state === 'failed',
  empty: read.state === 'done' && none,
  retry: read.onRetry,
});

/** One choice picked, then applied; nothing is sent before apply. */
export function usePickSheet(p: PickSheetProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const value = p.choices.some((c) => c.value === picked) ? picked : null;
  return {
    items: p.choices.map((c) => ({ value: c.value, label: c.label })),
    value: value ?? '',
    pick: setPicked,
    ...readShown(p.read ?? NO_READ, p.choices.length === 0),
    ready: value !== null && p.busy !== true,
    apply: () => {
      if (value !== null) p.onConfirm(value);
    },
  };
}
