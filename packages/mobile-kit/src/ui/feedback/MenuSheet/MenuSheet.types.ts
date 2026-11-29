import type { ReactNode } from 'react';

export interface MenuSheetProps {
  open: boolean;
  /** The sheet's name for screen readers. */
  label: string;
  testID: string;
  /** The scrim, Android's back or VoiceOver's escape: the owner sets `open` to false. */
  onClose: () => void;
  children: ReactNode;
}
