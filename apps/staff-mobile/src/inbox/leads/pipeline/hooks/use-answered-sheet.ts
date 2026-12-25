import { useRef, useState } from 'react';

/**
 * A move sheet whose pick closes it at once, so another card's sheet can be open when the first
 * answer arrives: `answered` changes the sheet only for its own card and says if it did. Leads
 * and deals share it, each with the id of its card.
 */
export function useAnsweredSheet<C, M extends { card: C }>(idOf: (card: C) => string) {
  const [moving, setMoving] = useState<M | null>(null);
  const openOn = useRef<string | null>(null);
  const show = (next: M | null) => {
    openOn.current = next === null ? null : idOf(next.card);
    setMoving(next);
  };
  const answered = (card: C, next: M | null = null): boolean => {
    const own = openOn.current === null || openOn.current === idOf(card);
    if (own) show(next);
    return own;
  };
  return { moving, show, answered, setMoving };
}
