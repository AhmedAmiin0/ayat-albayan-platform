import { View } from 'react-native';
import { t, type, useTheme, AppText } from '@ab/mobile-kit';
import { Pills } from '@/teacher/report/v2/ui/Pills';
import type { PickerRecentProps } from './PickerRecent.types';
import { recentItems } from './picker-recent.helpers';

/** The student's recent surahs as chips; nothing when there are none. */
export function PickerRecent({ recent, picked, onPick }: PickerRecentProps) {
  const { color } = useTheme();
  const label = t.reports.v2.picker.recent;
  if (recent.length === 0) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <AppText style={{ fontSize: type.size['2xs'], color: color.ink3 }}>{label}</AppText>
      <Pills
        label={label}
        items={recentItems(recent)}
        isOn={(n) => picked.includes(Number(n))}
        onPress={(n) => onPick(Number(n))}
      />
    </View>
  );
}
