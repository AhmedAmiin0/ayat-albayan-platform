/** What one staff view scrolls (docs/66 §1): inner scrollers, nesting, the frame, table boxes. */
export interface ScrollProbe {
  /** Overflowing vertical scrollers under the frame, outside a dialog: a short label each. */
  inner: string[];
  /** Inner scrollers that sit inside another scroller under the frame. */
  nested: string[];
  frame: boolean;
  tableBoxes: number;
  sideways: { frame: number; document: number };
}
