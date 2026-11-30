import { Pressable, View } from 'react-native';
import { shape, useTheme } from '@ab/mobile-kit';
import { KpiBody } from './KpiBody';
import type { KpiTileProps } from './KpiTile.types';

/** One number with its label. A tile with a work list is a button. */
export function KpiTile({ kpi, selected, onPress }: KpiTileProps) {
  const { color } = useTheme();
  const box = {
    flexBasis: '47%' as const,
    flexGrow: 1,
    minHeight: 88,
    padding: 12,
    borderRadius: shape.radius.md,
    borderWidth: selected ? 2 : 1,
    borderColor: selected ? color.lapis : color.rule,
    backgroundColor: color.raised,
  };
  if (!onPress) {
    return (
      <View style={box}>
        <KpiBody kpi={kpi} />
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${kpi.label}: ${kpi.value}`}
      onPress={onPress}
      style={box}
    >
      <KpiBody kpi={kpi} />
    </Pressable>
  );
}
