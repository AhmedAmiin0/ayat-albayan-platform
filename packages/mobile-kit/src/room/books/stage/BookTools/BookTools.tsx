import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText, FilterPills, SwitchRow } from '../../../../ui';
import { space } from '../../../../theme';
import { BandColors } from './BandColors';
import type { BookToolsProps } from './BookTools.types';
import { useBookTools } from './use-book-tools';

/** Pinned under the page: the tools, the highlighter's colours, the hint and the switch. */
export function BookTools(props: BookToolsProps) {
  const b = useBookTools(props);
  return (
    <View testID="book-tools" style={{ gap: space[2], paddingHorizontal: space[3] }}>
      {b.watching ? <AppText style={b.note}>{t.bookRoom.watch}</AppText> : null}
      {b.watching ? null : (
        <FilterPills
          items={b.items}
          value={b.picked}
          onChange={b.pick}
          accessibilityLabel={t.bookRoom.tools.title}
          role="radiogroup"
          wrap
        />
      )}
      {b.colors ? <BandColors pen={props.pen} /> : null}
      {b.watching ? null : <AppText style={b.note}>{b.hint}</AppText>}
      {b.letters ? (
        <SwitchRow
          label={t.bookRoom.typed.letters}
          value={b.lettersOn}
          onChange={b.setLetters}
          testID="book-letters"
        >
          <AppText style={b.note}>{t.bookRoom.typed.lettersHint}</AppText>
        </SwitchRow>
      ) : null}
      {b.leads ? (
        <SwitchRow
          label={t.bookRoom.perm}
          value={b.studentPerm}
          onChange={b.allow}
          testID="book-perm-student"
        />
      ) : null}
    </View>
  );
}
