import { Pressable, View } from 'react-native';
import { space } from '../../../theme';
import { AppText } from '../../primitives/AppText';
import { Ltr } from '../../primitives/Ltr';
import type { ListRowTitleProps } from './ListRowTitle.types';
import { useListRowTitle } from './use-list-row-title';

/**
 * ListRow's first line: the name (one line, «…» when long) and the LTR meta beside it. With
 * `link` the name is the row's header: bigger and bolder than the lines below,
 * its own tap target even inside a pressable row.
 */
export function ListRowTitle({ title, meta, metaStrong = false, link }: ListRowTitleProps) {
  const look = useListRowTitle({ linked: link !== undefined, metaStrong });
  const line = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
      <AppText numberOfLines={1} style={look.title}>
        {title}
      </AppText>
      {meta ? <Ltr style={look.meta}>{meta}</Ltr> : null}
    </View>
  );
  if (!link) return line;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={link.label}
      onPress={link.onPress}
      hitSlop={{ top: look.slop, bottom: look.slop }}
      style={({ pressed }) => ({ alignSelf: 'stretch', opacity: pressed ? 0.6 : 1 })}
    >
      {line}
    </Pressable>
  );
}
