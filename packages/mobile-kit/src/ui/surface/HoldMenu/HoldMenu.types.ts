import type { ReactNode } from 'react';
import type { LayoutChangeEvent, ViewStyle } from 'react-native';

/** The held element's edge: the menu and its preview line up with it, as the bubble does. */
export type HoldSide = 'start' | 'end';

export interface HoldMenuProps {
  open: boolean;
  /** A tap or swipe on the dimmed backdrop, Android's back or a screen reader's escape. */
  onClose: () => void;
  /** The menu's name for screen readers. */
  label: string;
  testID: string;
  /** The held element's top in the window; null (no touch, e.g. a screen reader) centres it. */
  at: number | null;
  side: HoldSide;
  /** Floats just above the preview, e.g. the chat's emoji reaction row. */
  reactions?: ReactNode;
  /** A copy of the held element, drawn where it was so it stays in view while the menu is open. */
  preview?: ReactNode;
  /** The rows: HoldMenuItem, and any short note between them. */
  children: ReactNode;
}

export interface HoldPlaceInput {
  at: number | null;
  /** The column's measured height; 0 before its first layout. */
  height: number;
  windowHeight: number;
  /** Whether a reaction row sits above the preview. */
  lead: boolean;
}

export interface HoldMenuView {
  column: ViewStyle;
  measure: (e: LayoutChangeEvent) => void;
  animation: 'fade' | 'none';
  tick: () => void;
}
