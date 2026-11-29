import type { ModalBottomSheetRef } from '@expo/ui/jetpack-compose';
import { useEffect, useRef, useState } from 'react';

/**
 * Material's sheet has no `open` prop: it shows while it is in the tree. On close it is asked to
 * hide and leaves the tree only once that settles, so it slides out; a reopen meanwhile keeps
 * it, and a hide from before the reopen no longer counts, so a second close waits for its own
 * slide-out. Nothing holds the ref on iOS, so the sheet there is never asked to hide.
 */
export function useSheetMount(open: boolean) {
  const sheet = useRef<ModalBottomSheetRef>(null);
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  useEffect(() => {
    if (open) return undefined;
    let live = true;
    const leave = () => {
      if (live) setMounted(false);
    };
    void sheet.current?.hide().then(leave, leave);
    return () => {
      live = false;
    };
  }, [open]);
  return { sheet, mounted };
}
