import type { ReactNode } from 'react';
import type { FilterPill } from '../PillButton';

export interface FilterPillsProps<V extends string> {
  items: readonly FilterPill<V>[];
  /** Null: none is chosen yet. */
  value: V | null;
  onChange: (value: V) => void;
  /** Names the group for screen readers, e.g. t.leads.statusFilter. */
  accessibilityLabel: string;
  /** 'radiogroup' when a pill sets a value (a student's status, the appearance), not a filter. */
  role?: 'tablist' | 'radiogroup';
  /**
   * Wrap onto as many rows as needed so every option is in view (a picker with a few choices: time
   * zone, source, package) instead of one scrolling row that hides most of them.
   */
  wrap?: boolean;
  /**
   * One row spread across the width with tighter pills (canvas ChatXFamilyEntry: five sections in
   * 358pt); it still scrolls sideways when a larger text size cannot fit them. Only where the strip
   * is given its width (a column, a flex: 1 wrapper): as an unsized child of a row its growing
   * strip takes the whole row on Android, and the siblings get none.
   */
  fit?: boolean;
  /**
   * A few tight pills beside other controls on one row (the schedule's day / week / month next to
   * its date): a 4pt gap, never growing; with large text the strip shrinks and scrolls sideways.
   */
  dense?: boolean;
  /**
   * Keep the picked pill in view: the scrolling row moves to it once laid out (a list that opens
   * on a later stage). Off by default, so existing rows stay as they are.
   */
  follow?: boolean;
}

/** The frame the pills sit in: a wrapping row or one sideways-scrolling row. */
export interface PillsRowProps {
  role: 'tablist' | 'radiogroup';
  accessibilityLabel: string;
  fit: boolean;
  dense: boolean;
  children: ReactNode;
  /** The picked value, when the row follows the pick (each child's key is its value). */
  follow?: string;
}
