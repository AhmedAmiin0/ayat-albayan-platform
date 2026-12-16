/** What one staff view scrolls (docs/66 §1): inner scrollers, nesting, the frame, table boxes. */
export interface ScrollProbe {
  /** Overflowing vertical scrollers under the frame, outside a dialog: a short label each. */
  inner: string[];
  /** Inner scrollers that sit inside another scroller under the frame. */
  nested: string[];
  frame: boolean;
  /** How far the frame's content runs past its height, in px (for the failure message). */
  frameOver: number;
  /** Up to three deepest elements outside any inner scroller that end below the frame. */
  below: string[];
  tableBoxes: number;
  sideways: { frame: number; document: number };
}
