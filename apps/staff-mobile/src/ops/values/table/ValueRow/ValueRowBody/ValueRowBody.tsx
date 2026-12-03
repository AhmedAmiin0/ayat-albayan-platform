import { View } from 'react-native';
import { t, type, useTheme, AppText, Chevron } from '@ab/mobile-kit';
import type { ValueRowBodyProps } from './ValueRowBody.types';

/** The label (with «saving» under it) and the value, with a chevron when the row opens a sheet. */
export function ValueRowBody({ label, value, saving, opens }: ValueRowBodyProps) {
  const { color } = useTheme();
  const text = { fontSize: type.size.sm, lineHeight: type.lineHeight(type.size.sm) };
  return (
    <>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText style={{ ...text, fontFamily: type.ui[500], color: color.ink }}>{label}</AppText>
        {saving ? (
          <AppText style={{ fontFamily: type.ui[600], fontSize: type.size.xs, color: color.ink2 }}>
            {t.settingsValues.saving}
          </AppText>
        ) : null}
      </View>
      <View
        style={{
          flexShrink: 1,
          maxWidth: '45%',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
        }}
      >
        <AppText
          numberOfLines={2}
          style={{
            ...text,
            flexShrink: 1,
            fontFamily: type.ui[600],
            color: color.ink,
            fontVariant: ['tabular-nums'],
          }}
        >
          {value}
        </AppText>
        {opens ? <Chevron to="next" color={color.ink3} size={16} /> : null}
      </View>
    </>
  );
}
