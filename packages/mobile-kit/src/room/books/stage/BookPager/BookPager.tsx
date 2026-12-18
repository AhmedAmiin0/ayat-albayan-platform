import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText, Button } from '../../../../ui';
import { space, type, useTheme } from '../../../../theme';
import type { BookPagerProps } from './BookPager.types';
import { useBookPager } from './use-book-pager';

/** Previous and next for the leader around the page's place; a follow line for everyone else. */
export function BookPager(props: BookPagerProps) {
  const { color } = useTheme();
  const p = useBookPager(props);
  return (
    <View style={p.row}>
      {p.leads ? (
        <Button
          variant="secondary"
          label={t.bookRoom.prev}
          disabled={!p.canPrev}
          onPress={p.prev}
        />
      ) : null}
      <View style={{ flex: 1, alignItems: 'center', gap: space[1] }}>
        <AppText testID="book-where" style={{ fontSize: type.size.sm, color: color.ink2 }}>
          {p.where}
        </AppText>
        {p.leads ? null : (
          <AppText style={{ fontSize: type.size.xs, color: color.ink3 }}>
            {t.bookRoom.follow}
          </AppText>
        )}
      </View>
      {p.leads ? (
        <Button
          variant="secondary"
          label={t.bookRoom.next}
          disabled={!p.canNext}
          onPress={p.next}
        />
      ) : null}
    </View>
  );
}
