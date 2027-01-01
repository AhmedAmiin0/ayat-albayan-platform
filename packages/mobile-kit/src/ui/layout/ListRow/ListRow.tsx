import { Pressable, View } from 'react-native';
import { ListRowBody } from './ListRowBody';
import type { ListRowProps } from './ListRow.types';
import { useListRow } from './use-list-row';

/**
 * One list row, 56pt minimum. Inside an inset group (LazyList, InsetGroup: the app's container
 * rule) the group draws the fill and the rules between rows; alone it keeps its own fill and
 * hairline below.
 */
export function ListRow(props: ListRowProps) {
  const { row, pressStyle, onPress, accessibilityHint, accessibilityLabel, body } =
    useListRow(props);
  if (!onPress) {
    return (
      <View style={row}>
        <ListRowBody {...body} />
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={accessibilityHint}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={pressStyle}
    >
      <ListRowBody {...body} />
    </Pressable>
  );
}
