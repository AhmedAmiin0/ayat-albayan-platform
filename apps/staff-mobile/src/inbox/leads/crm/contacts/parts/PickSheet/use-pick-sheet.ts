import { useState } from 'react';
import type { PickSheetProps } from './PickSheet.types';

/** One choice picked, then applied; nothing is sent before apply. */
export function usePickSheet(p: PickSheetProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const value = p.choices.some((c) => c.value === picked) ? picked : null;
  return {
    items: p.choices.map((c) => ({ value: c.value, label: c.label })),
    value: value ?? '',
    pick: setPicked,
    ready: value !== null && p.busy !== true,
    apply: () => {
      if (value !== null) p.onConfirm(value);
    },
  };
}
