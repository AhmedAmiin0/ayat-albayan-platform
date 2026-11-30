import { View } from 'react-native';
import { AppText, SlotButton, type, useTheme } from '@ab/mobile-kit';
import type { SlotDayProps } from '@/booking/trial/components/SlotStep/SlotStep.types';

/** One viewer day: its heading and a button per free start. */
export function SlotDay({ day, tz, viewer, multi, picks, onPick }: SlotDayProps) {
  const { color } = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <AppText
        accessibilityRole="header"
        style={{
          fontFamily: type.ui[600],
          fontSize: type.size.sm,
          color: color.ink,
        }}
      >
        {day.label}
      </AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {day.slots.map((slot) => (
          <SlotButton
            key={slot.starts_at}
            startsAt={slot.starts_at}
            tz={tz}
            viewer={viewer}
            role={multi ? 'checkbox' : 'button'}
            selected={picks.includes(slot.starts_at)}
            onPick={onPick}
          />
        ))}
      </View>
    </View>
  );
}
