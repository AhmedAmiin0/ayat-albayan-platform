import type { ReactNode } from 'react';
import type { FilterPill } from '../PillButton';

export interface FilterPillsProps<V extends string> {
  items: readonly FilterPill<V>[];
  value: V;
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
   * 358pt); it still scrolls sideways when a larger text size cannot fit them.
   */
  fit?: boolean;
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
  children: ReactNode;
  /** The values of the children in order and the picked one, when the row follows the pick. */
  follow?: { values: readonly string[]; picked: string };
}
