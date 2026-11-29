import { View } from 'react-native';
import { type, useTheme } from '../../../../theme';
import { ListRowTitle } from '../../../lists/ListRowTitle';
import { AppText } from '../../../primitives/AppText';
import type { ListRowBodyProps } from '../ListRow.types';

/** The row's slots in order: leading, the title block (title, subtitle, tags), trailing. */
export function ListRowBody(p: ListRowBodyProps) {
  const { color } = useTheme();
  return (
    <>
      {p.leading}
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
      {/* RN items don't shrink by default: uncapped, a long chip word squeezes the name to «…». */}
      {p.trailing ? (
        <View testID="list-row-trailing" style={{ flexShrink: 1, maxWidth: '45%' }}>
          {p.trailing}
        </View>
      ) : null}
    </>
  );
}
