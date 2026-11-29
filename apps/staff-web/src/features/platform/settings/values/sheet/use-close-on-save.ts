import { useEffect, useState } from 'react';

/** Closes only when a save of this key lands, never after a refused, cancelled or failed save. */
export function useCloseOnSave(savedAt: number | undefined, onClose: () => void) {
  const [openedAt] = useState(savedAt);
  useEffect(() => {
    if (savedAt !== openedAt) onClose();
  }, [savedAt, openedAt, onClose]);
}
