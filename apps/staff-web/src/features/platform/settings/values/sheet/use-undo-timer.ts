import { useEffect, useState } from 'react';

/** Calls `onDismiss` after `duration`; the count restarts once hover and focus have left. */
export function useUndoTimer(onDismiss: () => void, duration: number) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (hovered || focused) return;
    const id = setTimeout(onDismiss, duration);
    return () => clearTimeout(id);
  }, [hovered, focused, onDismiss, duration]);
  return { setHovered, setFocused };
}
