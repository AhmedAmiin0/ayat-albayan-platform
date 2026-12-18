import { View } from 'react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { FilterPills } from '../../../../../ui';
import { shape, space, useTheme } from '../../../../../theme';
import type { BandColorsProps } from './BandColors.types';
import { useBandColors } from './use-band-colors';

/** The highlighter's colours, each named (never colour alone), with the picked tint beside. */
export function BandColors(props: BandColorsProps) {
  const { color } = useTheme();
  const b = useBandColors(props);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={{
          width: space[5],
          height: space[5],
          borderRadius: shape.radius.pill,
          borderWidth: shape.stroke.thin,
          borderColor: color.ruleStrong,
          backgroundColor: b.tint,
        }}
      />
      <FilterPills
        items={b.items}
        value={b.picked}
        onChange={b.pick}
        accessibilityLabel={t.bookRoom.colors.title}
        role="radiogroup"
      />
    </View>
  );
}
