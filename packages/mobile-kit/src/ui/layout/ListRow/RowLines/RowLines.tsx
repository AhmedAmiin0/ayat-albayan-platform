import { View } from 'react-native';
import { type, useTheme } from '../../../../theme';
import { ListRowTitle } from '../../../lists/ListRowTitle';
import { AppText } from '../../../primitives/AppText';
import type { RowLinesProps } from './RowLines.types';

/** A row's text: the title line, then the subtitle and the tags when there are any. */
export function RowLines(p: RowLinesProps) {
  const { color } = useTheme();
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <ListRowTitle title={p.title} meta={p.meta} metaStrong={p.metaStrong} link={p.titleLink} />
      {p.subtitle ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          {p.subtitleLeading}
          <AppText
            numberOfLines={1}
            accessibilityLabel={p.subtitleLabel}
            style={{
              flexShrink: 1,
              fontFamily: type.ui[400],
              fontSize: type.size.xs,
              lineHeight: type.lineHeight(type.size.xs),
              color: color.ink2,
              fontVariant: ['tabular-nums'],
            }}
          >
            {p.subtitle}
          </AppText>
        </View>
      ) : null}
      {p.tags ? (
        <View
          testID="list-row-tags"
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            columnGap: 8,
            rowGap: 4,
          }}
        >
          {p.tags}
        </View>
      ) : null}
    </View>
  );
}
