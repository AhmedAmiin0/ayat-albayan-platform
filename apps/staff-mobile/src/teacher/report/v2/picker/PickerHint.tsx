import { type, useTheme, AppText } from '@ab/mobile-kit';

/** A short line of help under the surah list. */
export function PickerHint({ children }: { children: string }) {
  const { color } = useTheme();
  return <AppText style={{ fontSize: type.size.xs, color: color.ink2 }}>{children}</AppText>;
}
