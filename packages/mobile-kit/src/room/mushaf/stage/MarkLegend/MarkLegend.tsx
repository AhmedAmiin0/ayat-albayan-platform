import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText } from '../../../../ui';
import { space, type, useTheme } from '../../../../theme';
import { kindSwatch, LEGEND, markSign, SWATCH_BOX, toolSwatch } from '../../look';

/** What each tint, line and sign means, under the page; the words say it, the rest repeats it. */
export function MarkLegend() {
  const { color } = useTheme();
  return (
    <View
      accessibilityLabel={t.mushaf.watch.legend}
      style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space[3] }}
    >
      {LEGEND.map((e) => (
        <View key={e.key} style={{ flexDirection: 'row', alignItems: 'center', gap: space[1] }}>
          <View
            style={[SWATCH_BOX, e.kind ? kindSwatch(e.kind, color) : toolSwatch('shade', color)]}
          />
          <AppText style={{ fontSize: type.size['2xs'], color: color.ink3 }}>
            {e.kind ? `${markSign(e.kind)} ${e.label}` : e.label}
          </AppText>
        </View>
      ))}
    </View>
  );
}
