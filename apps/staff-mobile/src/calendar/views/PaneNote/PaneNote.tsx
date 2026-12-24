import { AppText, type, useTheme } from '@ab/mobile-kit';
import { paneNote } from './pane-note.helpers';
import type { PaneNoteProps } from './PaneNote.types';

/** A quiet line over the grid: updating while the next period loads, or offline. */
export function PaneNote({ read }: PaneNoteProps) {
  const { color } = useTheme();
  const note = paneNote(read);
  if (note === null) return null;
  return (
    <AppText
      testID="pane-note"
      accessibilityLiveRegion="polite"
      numberOfLines={1}
      style={{ fontSize: type.size.xs, color: color.ink3 }}
    >
      {note}
    </AppText>
  );
}
