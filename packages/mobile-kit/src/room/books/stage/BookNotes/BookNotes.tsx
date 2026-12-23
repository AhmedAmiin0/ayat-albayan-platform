import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText, SwitchRow } from '../../../../ui';
import { space } from '../../../../theme';
import type { BookNotesProps } from './BookNotes.types';
import { useBookNotes } from './use-book-notes';

/** Under the page, scrolling with it: the hint or the watching line and the student switch. */
export function BookNotes(props: BookNotesProps) {
  const n = useBookNotes(props);
  return (
    <View style={{ gap: space[2] }}>
      <AppText style={n.note}>{n.line}</AppText>
      {n.leads ? (
        <SwitchRow
          label={t.bookRoom.perm}
          value={n.studentPerm}
          onChange={n.allow}
          testID="book-perm-student"
        />
      ) : null}
    </View>
  );
}
