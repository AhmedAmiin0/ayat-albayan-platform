import type { ViewStyle } from 'react-native';

export interface PasswordToggleProps {
  shown: boolean;
  onToggle: () => void;
}

export interface PasswordToggleView {
  /** The eye is struck through once the typed text is shown. */
  strike: boolean;
  ink: string;
  frame: (state: { pressed: boolean }) => ViewStyle;
}
