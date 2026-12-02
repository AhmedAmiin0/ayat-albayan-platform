import type { ReactNode } from 'react';

export interface ScreenProps {
  children: ReactNode;
  scroll?: boolean;
  /**
   * A chat: 8pt top and between blocks, and the bottom safe area too (a full screen above the
   * tabs).
   */
  chat?: boolean;
  /**
   * The last child is a vertical list that runs under the floating tab bar and adds
   * useTabBarInset() to its contentContainerStyle; the header blocks above it stack 8pt apart, so
   * the first row shows early.
   */
  list?: boolean;
  /**
   * Inside a <Modal> sheet: no bar is drawn there, but context crosses the Modal, so the inset is
   * ignored.
   */
  sheet?: boolean;
}

export type ScreenLayout = Pick<ScreenProps, 'chat' | 'list' | 'sheet'>;
