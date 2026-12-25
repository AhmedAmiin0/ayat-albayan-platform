import { useEffect, useEffectEvent } from 'react';

/** A popover fixed to the viewport would drift from its anchor: a scroll or a resize closes it. */
export function useCloseOnMove(open: boolean, close: () => void): void {
  const shut = useEffectEvent(close);
  useEffect(() => {
    if (!open) return;
    const onMove = () => shut();
    window.addEventListener('scroll', onMove, true);
    window.addEventListener('resize', onMove);
    return () => {
      window.removeEventListener('scroll', onMove, true);
      window.removeEventListener('resize', onMove);
    };
  }, [open]);
}
