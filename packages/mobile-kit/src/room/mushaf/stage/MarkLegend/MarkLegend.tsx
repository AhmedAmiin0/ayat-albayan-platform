import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText } from '../../../../ui';
import { space, type, useTheme } from '../../../../theme';
import { LEGEND, SWATCH_BOX, toolSwatch } from '../../look';

/** What each tint means, under the page; the words say it, the swatch only repeats it. */
export function MarkLegend() {
  const { color } = useTheme();
  return (
    <View
      accessibilityLabel={t.mushaf.watch.legend}
      style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space[3] }}
    >
      {LEGEND.map((e) => (
        <View key={e.key} style={{ flexDirection: 'row', alignItems: 'center', gap: space[1] }}>
          <View style={[SWATCH_BOX, toolSwatch(e.look, color)]} />
          <AppText style={{ fontSize: type.size['2xs'], color: color.ink3 }}>{e.label}</AppText>
        </View>
      ))}
    </View>
  );
}
