import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { FilterPills } from '../../../../ui';
import { space } from '../../../../theme';
import { BandColors } from './BandColors';
import type { BookToolsProps } from './BookTools.types';
import { useBookTools } from './use-book-tools';

/** Pinned under the page: one sideways row of tools, and the colours while highlighting. */
export function BookTools(props: BookToolsProps) {
  const b = useBookTools(props);
  if (b.watching) return null;
  return (
    <View testID="book-tools" style={{ gap: space[2], paddingHorizontal: space[3] }}>
      <FilterPills
        items={b.items}
        value={b.picked}
        onChange={b.pick}
        accessibilityLabel={t.bookRoom.tools.title}
        role="radiogroup"
      />
      {b.colors ? <BandColors pen={props.pen} /> : null}
    </View>
  );
}
