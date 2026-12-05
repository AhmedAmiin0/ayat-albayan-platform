import { Pressable, View } from 'react-native';
import { t, AppText } from '@ab/mobile-kit';
import type { DayChipsProps } from './DayChips.types';
import { useDayChips } from './use-day-chips';

/** R-LEAD-03: any number of days. */
export function DayChips(props: DayChipsProps) {
  const d = useDayChips(props);
  return (
    <View style={{ gap: 6 }}>
      <View
        accessibilityLabel={props.accessibilityLabel ?? t.leads.availableDays}
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}
      >
        {d.days.map((c) => (
          <Pressable
            key={c.day}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: c.on, disabled: c.fixed }}
            accessibilityLabel={c.label}
            disabled={c.fixed}
            onPress={() => d.toggle(c.day)}
            hitSlop={{ top: 4, bottom: 4 }}
            style={d.chipStyle(c.on)}
          >
            <AppText style={d.textStyle(c.on)}>{c.label}</AppText>
          </Pressable>
        ))}
      </View>
      {props.locked === undefined ? null : (
        <AppText style={d.noteStyle}>{t.booking.dayLocked}</AppText>
      )}
    </View>
  );
}
