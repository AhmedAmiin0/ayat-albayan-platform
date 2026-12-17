import { AppText } from '../../../../ui';
import { type, useTheme } from '../../../../theme';
import type { PageNotesProps } from './PageNotes.types';
import { usePageNotes } from './use-page-notes';

/**
 * The page's marks and pointers in words. A word nested in running text is not an element of its
 * own on a phone screen reader, so this line is how the marks are heard.
 */
export function PageNotes(props: PageNotesProps) {
  const { color } = useTheme();
  const notes = usePageNotes(props);
  return (
    <AppText
      testID="mushaf-page-notes"
      accessibilityLiveRegion="polite"
      style={{ fontSize: type.size.xs, color: color.ink2 }}
    >
      {notes.line}
    </AppText>
  );
}
