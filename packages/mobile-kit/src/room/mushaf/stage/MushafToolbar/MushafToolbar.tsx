import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText, Chevron, IconButton } from '../../../../ui';
import { space, type, useTheme } from '../../../../theme';
import { SurahPicker } from '../SurahPicker';
import type { MushafToolbarProps } from './MushafToolbar.types';
import { useMushafToolbar } from './use-mushaf-toolbar';

/** Page turns, the surah and page on screen, and the surah picker. */
export function MushafToolbar(props: MushafToolbarProps) {
  const { color } = useTheme();
  const bar = useMushafToolbar(props);
  return (
    <View
      accessibilityRole="toolbar"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space[2],
        paddingHorizontal: space[3],
      }}
    >
      <View style={{ display: bar.turn }}>
        <IconButton
          label={t.mushaf.prev}
          testID="mushaf-prev"
          disabled={bar.atFirst}
          onPress={bar.prev}
        >
          <Chevron to="prev" color={color.coverInk} />
        </IconButton>
      </View>
      <AppText
        testID="mushaf-where"
        accessibilityLiveRegion="polite"
        style={{ flex: 1, textAlign: 'center', fontSize: type.size.sm, color: color.coverInk }}
      >
        {bar.header}
      </AppText>
      {bar.turns ? <SurahPicker room={props.room} /> : null}
      <View style={{ display: bar.turn }}>
        <IconButton
          label={t.mushaf.next}
          testID="mushaf-next"
          disabled={bar.atLast}
          onPress={bar.next}
        >
          <Chevron to="next" color={color.coverInk} />
        </IconButton>
      </View>
    </View>
  );
}
