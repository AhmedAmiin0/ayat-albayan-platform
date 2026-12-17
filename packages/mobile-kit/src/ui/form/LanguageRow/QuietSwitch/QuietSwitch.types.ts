import type { Locale } from '@ab/core';

export interface QuietSwitchProps {
  other: Locale;
  onPress: () => void;
}
