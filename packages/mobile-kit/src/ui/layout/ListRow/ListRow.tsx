import { Pressable, View, type ViewStyle } from 'react-native';
import { useTheme } from '../../../theme';
import { useInset } from '../../surface/Inset';
import type { ListRowProps } from './ListRow.types';
import { RowLines } from './RowLines';

/**
 * One list row, 56pt minimum. Inside an inset group (LazyList, InsetGroup: the app's container
 * rule) the group draws the fill and the rules between rows; alone it keeps its own fill and
 * hairline below.
 */
export function ListRow(props: ListRowProps) {
  const { leading, trailing, onPress, accessibilityHint, ...lines } = props;
  const { color } = useTheme();
  const inset = useInset();
  const row: ViewStyle = {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    ...(inset
      ? null
      : { borderBottomWidth: 1, borderBottomColor: color.rule, backgroundColor: color.raised }),
  };
  const body = (
    <>
      {leading}
      <RowLines {...lines} />
      {/* RN items don't shrink by default: uncapped, a long chip word squeezes the name to «…». */}
      {trailing ? (
        <View testID="list-row-trailing" style={{ flexShrink: 1, maxWidth: '45%' }}>
          {trailing}
        </View>
      ) : null}
    </>
  );
  if (!onPress) return <View style={row}>{body}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => [
        row,
        pressed ? { backgroundColor: color.sunk, opacity: 0.85 } : null,
      ]}
    >
      {body}
    </Pressable>
  );
}
