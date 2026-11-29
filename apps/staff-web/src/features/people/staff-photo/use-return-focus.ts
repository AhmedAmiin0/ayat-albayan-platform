import { useEffect, useRef } from 'react';

/** Focus back on the picker once the confirm closes and it is enabled (never on first render). */
export function useReturnFocus(confirming: boolean, busy: boolean) {
  const picker = useRef<HTMLInputElement>(null);
  const owed = useRef(false);
  useEffect(() => {
    if (confirming) owed.current = true;
    else if (owed.current && !busy) {
      owed.current = false;
      picker.current?.focus();
    }
  }, [confirming, busy]);
  return picker;
}
