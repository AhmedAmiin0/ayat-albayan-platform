import type { ReactNode } from 'react';
import type { Edge } from 'react-native-safe-area-context';
import type { ViewStyle } from 'react-native';

export interface ScreenProps {
  children: ReactNode;
  scroll?: boolean;
  /** A chat: 8pt top and between blocks, and the bottom safe area (full screen above the tabs). */
  chat?: boolean;
  /**
   * The last child is a vertical list that runs under the floating tab bar and adds
   * useTabBarInset() to its contentContainerStyle; the header blocks above it stack 8pt apart, so
   * the first row shows early.
   */
  list?: boolean;
  /** Inside a <Modal> sheet: no bar is drawn there, but context crosses the Modal, so no inset. */
  sheet?: boolean;
}

export type ScreenFlags = Required<Omit<ScreenProps, 'children' | 'scroll'>>;

export interface ScreenView {
  edges: readonly Edge[];
  body: ViewStyle;
  scrollContent: ViewStyle;
}
