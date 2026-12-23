import type { CSSProperties } from 'react';

const ITEM_PX = 44;
const PAD_PX = 12;
const GAP_PX = 4;

export interface MenuPlaceInput {
  /** The trigger's box in the viewport. */
  rect: Pick<DOMRect, 'top' | 'bottom' | 'left' | 'right'>;
  viewport: { width: number; height: number };
  rtl: boolean;
  items: number;
}

/**
 * Fixed to the viewport (a table's overflow box would clip it), its end edge on the button's;
 * upward when the rows below have no room for it and the screen above has more.
 */
export function placeMenu({ rect, viewport, rtl, items }: MenuPlaceInput): CSSProperties {
  const below = viewport.height - rect.bottom;
  const up = below < items * ITEM_PX + PAD_PX && rect.top > below;
  const vertical = up
    ? { bottom: viewport.height - rect.top + GAP_PX }
    : { top: rect.bottom + GAP_PX };
  const side = rtl ? { left: rect.left } : { right: viewport.width - rect.right };
  return { position: 'fixed', ...vertical, ...side };
}
