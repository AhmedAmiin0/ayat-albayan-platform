import { View } from 'react-native';
import { t, space, type, useTheme, AppText, Checkbox } from '@ab/mobile-kit';
import type { JuzRowProps } from './JuzRow.types';

/** A 44 pt checkbox row: the juz number, its name and, when on the track, the on-track tag. */
export function JuzRow({ row, onPick }: JuzRowProps) {
  const { color } = useTheme();
  return (
    <Checkbox
      label={row.label}
      checked={row.checked}
      disabled={row.taken}
      onChange={() => onPick(row.juz)}
      side="end"
      inset
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
        <AppText style={{ fontFamily: type.ui[600], fontSize: type.size.base, color: color.ink }}>
          {row.item}
        </AppText>
        <AppText style={{ flex: 1, fontSize: type.size.sm, color: color.ink2 }}>{row.name}</AppText>
        {row.taken ? (
          <AppText style={{ fontSize: type.size['2xs'], color: color.ink3 }}>
            {t.reports.v2.picker.onTrack}
          </AppText>
        ) : null}
      </View>
    </Checkbox>
  );
}
