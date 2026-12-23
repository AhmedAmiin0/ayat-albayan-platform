import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText, Chevron, IconButton } from '../../../../ui';
import { space, type, useTheme } from '../../../../theme';
import type { BookPagerProps } from './BookPager.types';
import { useBookPager } from './use-book-pager';

/** One compact row: the leader's page turns around the page's place, as the mushaf's toolbar. */
export function BookPager(props: BookPagerProps) {
  const { color } = useTheme();
  const p = useBookPager(props);
  return (
    <View accessibilityRole="toolbar" style={p.row}>
      <View style={{ display: p.turn }}>
        <IconButton label={t.bookRoom.prev} disabled={!p.canPrev} onPress={p.prev}>
          <Chevron to="prev" color={color.ink} />
        </IconButton>
      </View>
      <View style={{ flex: 1, alignItems: 'center' }}>
        <AppText
          testID="book-where"
          accessibilityLiveRegion="polite"
          style={{ fontSize: type.size.sm, color: color.ink2, textAlign: 'center' }}
        >
          {p.where}
        </AppText>
        {p.leads ? null : (
          <AppText style={{ fontSize: type.size.xs, color: color.ink3 }}>
            {t.bookRoom.follow}
          </AppText>
        )}
      </View>
      <View style={{ display: p.turn }}>
        <IconButton label={t.bookRoom.next} disabled={!p.canNext} onPress={p.next}>
          <Chevron to="next" color={color.ink} />
        </IconButton>
      </View>
    </View>
  );
}
