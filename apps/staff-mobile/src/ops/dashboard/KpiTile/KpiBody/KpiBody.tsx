import { View } from 'react-native';
import { type, useTheme, AppText } from '@ab/mobile-kit';
import type { Kpi } from '@/ops/dashboard/kpis';

/** The number over its label; saffron when work is waiting. */
export function KpiBody({ kpi }: { kpi: Kpi }) {
  const { color } = useTheme();
  return (
    <View style={{ gap: 4 }}>
      <AppText
        style={{
          fontFamily: type.ui[700],
          fontSize: type.size.h2,
          lineHeight: type.lineHeight(type.size.h2),
          color: kpi.act ? color.act : color.ink,
          fontVariant: ['tabular-nums'],
        }}
      >
        {String(kpi.value)}
      </AppText>
      <AppText
        numberOfLines={2}
        style={{
          fontFamily: type.ui[500],
          fontSize: type.size.xs,
          lineHeight: type.lineHeight(type.size.xs),
          color: color.ink2,
        }}
      >
        {kpi.label}
      </AppText>
    </View>
  );
}
