import { View } from 'react-native';
import { t, type, useTheme, AppText, IconButton, ChevronDownIcon, PhoneIcon } from '@ab/mobile-kit';
import type { CallTopBarProps } from './CallTopBar.types';

export function CallTopBar({ onMinimise }: CallTopBarProps) {
  const { color } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <PhoneIcon color={color.coverInk} size={16} />
        <AppText style={{ fontSize: type.size.xs, color: color.coverInk }}>
          {t.calls.voiceCall}
        </AppText>
      </View>
      <IconButton label={t.calls.controls.minimise} onPress={onMinimise}>
        <ChevronDownIcon color={color.coverInk} />
      </IconButton>
    </View>
  );
}
