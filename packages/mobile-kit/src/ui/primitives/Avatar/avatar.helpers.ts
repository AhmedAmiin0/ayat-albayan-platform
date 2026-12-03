import { avatarTone, avatarTones } from '@ab/catalog';
import { StyleSheet } from 'react-native';
import type { Theme } from '../../../theme';
import type { AvatarSize } from './Avatar.types';

export const DIAMETER: Readonly<Record<AvatarSize, number>> = {
  sm: 28,
  md: 36,
  row: 44,
  lg: 64,
  xl: 96,
};

/** The hairline around the circle (web: an inset 1px rule): rule-strong, rule-input in dark. */
export const frameOf = (theme: Theme, d: number) => ({
  width: d,
  height: d,
  borderRadius: d / 2,
  borderWidth: StyleSheet.hairlineWidth,
  borderColor: theme.name === 'dark' ? theme.color.ruleInput : theme.color.ruleStrong,
});

const HIDDEN = {
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants' as const,
};

/** In a row that already reads the name the avatar is hidden; else it is an image named by it. */
export const avatarA11y = (name: string, decorative: boolean) =>
  decorative
    ? HIDDEN
    : { accessible: true, accessibilityRole: 'image' as const, accessibilityLabel: name };

/** The photo to show: none once this very source failed, so a new source tries again. */
export const shownPhoto = (src: string | null | undefined, failed: string | null) =>
  src && failed !== src ? src : null;

/** One person keeps one tone on every screen: the id seeds it, else the name. */
export function toneOf(theme: Theme, seed: string) {
  const tones = avatarTones[theme.name];
  return tones[avatarTone(seed)] ?? tones[0];
}
