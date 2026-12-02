import { type, useTheme, AppText } from '@ab/mobile-kit';
import type { PickerHintProps } from './PickerHint.types';

/** A short line of help under the surah list. */
export function PickerHint({ children }: PickerHintProps) {
  const { color } = useTheme();
  return <AppText style={{ fontSize: type.size.xs, color: color.ink2 }}>{children}</AppText>;
}
