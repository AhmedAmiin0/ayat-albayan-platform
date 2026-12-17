import type { ReactNode } from 'react';
import type { Palette } from '../../../theme';
import type { RoundTone } from './round-button.schemas';

export interface RoundButtonProps {
  label: string;
  tone: RoundTone;
  onPress: () => void;
  /** A toggle: its state is read out and the circle fills. */
  pressed?: boolean;
  icon: (ink: string) => ReactNode;
  /** The spoken name when it says more than the word under the circle (a count, a route). */
  accessibilityLabel?: string;
}

export interface RoundLookInput {
  tone: RoundTone;
  pressed: boolean | undefined;
  color: Palette;
  /** Reduce Transparency is on. */
  opaque: boolean;
}

export interface RoundLook {
  fill: string;
  ink: string;
  edge: { borderWidth?: number; borderColor?: string };
  /** The system's Liquid Glass fills the circle under the icon (iOS 26 and later). */
  liquid: boolean;
}
