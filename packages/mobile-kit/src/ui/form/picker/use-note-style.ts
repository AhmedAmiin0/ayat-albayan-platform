import { type, useTheme } from '../../../theme';

/** The small second-ink line of a slot picker: notes, hints and the empty state. */
export function useNoteStyle() {
  const { color } = useTheme();
  const size = type.size.sm;
  const lineHeight = type.lineHeight(size);
  return { fontFamily: type.ui[500], fontSize: size, lineHeight, color: color.ink2 };
}
