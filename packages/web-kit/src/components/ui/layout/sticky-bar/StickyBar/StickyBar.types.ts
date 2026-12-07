import type { ReactNode } from 'react';

export interface StickyBarProps {
  /** The bar's actions (a save, a send, a cancel) and a short status or hint. */
  children: ReactNode;
  /** Names the bar as a group for screen readers when the page has more than one. */
  label?: string;
  /** The surface under the bar: the page (default) or a card or dialog body. */
  surface?: 'page' | 'card';
  className?: string;
}
