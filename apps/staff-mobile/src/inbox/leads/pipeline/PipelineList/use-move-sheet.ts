import type { PipelineCard, PipelineMove } from '@ab/shared';
import { useRef, useState } from 'react';

interface Moving {
  card: PipelineCard;
  confirm: PipelineMove | null;
}

/**
 * The open move sheet. A pick closes it at once, so another card's sheet can be open when the
 * first answer arrives: `answered` changes the sheet only for its own card and says if it did.
 */
export function useMoveSheet() {
  const [moving, setMoving] = useState<Moving | null>(null);
  const openOn = useRef<string | null>(null);
  const show = (next: Moving | null) => {
    openOn.current = next?.card.lead_id ?? null;
    setMoving(next);
  };
  const answered = (card: PipelineCard, confirm: PipelineMove | null = null): boolean => {
    const own = openOn.current === null || openOn.current === card.lead_id;
    if (own) show(confirm === null ? null : { card, confirm });
    return own;
  };
  const back = () => setMoving((m) => (m === null ? null : { ...m, confirm: null }));
  return { moving, show, answered, back };
}
