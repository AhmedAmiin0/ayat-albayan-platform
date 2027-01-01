import type { ReactNode, Ref } from 'react';
import type { PressableStateCallbackType, View, ViewStyle } from 'react-native';
import type { useTheme } from '../../../theme';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  /** docs/07 §6: primary is the ONE filled button of a sheet or section. */
  variant?: ButtonVariant;
  /** Disabled and announced busy; pass a label that says so. */
  busy?: boolean;
  /** Not usable yet (nothing picked): disabled, not announced busy; a hint nearby says why. */
  disabled?: boolean;
  /** For a button that shows and hides more: announced open or closed. */
  expanded?: boolean;
  /** The spoken name when the label repeats down a list. */
  accessibilityLabel?: string;
  accessibilityHint?: string | undefined;
  /** A leading icon in the label's colour; decorative, the icon set hides it from readers. */
  icon?: (color: string) => ReactNode;
  /** The pressable, e.g. to move screen-reader focus to it (focusNode). */
  ref?: Ref<View>;
}

export type Palette = ReturnType<typeof useTheme>['color'];

export interface Look {
  bg: string;
  ink: string;
  edge: number;
  edgeColor: string;
}

export type PressStyle = (state: PressableStateCallbackType) => ViewStyle;
