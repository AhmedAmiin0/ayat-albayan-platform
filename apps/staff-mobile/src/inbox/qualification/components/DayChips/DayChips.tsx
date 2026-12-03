import { Pressable, View } from 'react-native';
import { t, AppText } from '@ab/mobile-kit';
import { WEEK_ORDER } from '@/inbox/qualification/lib/qualification-form';
import type { DayChipsProps } from './DayChips.types';
import { useDayChips } from './use-day-chips';

const weekday: Record<string, string> = t.enums.weekday;

/** R-LEAD-03: any number of days. */
export function DayChips(props: DayChipsProps) {
  const { locked, accessibilityLabel = t.leads.availableDays } = props;
  const d = useDayChips(props);
  return (
    <View style={{ gap: 6 }}>
      <View
        accessibilityLabel={accessibilityLabel}
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}
      >
        {WEEK_ORDER.map((day) => {
          const fixed = day === locked;
          const on = d.isOn(day);
          return (
            <Pressable
              key={day}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on, disabled: fixed }}
              accessibilityLabel={weekday[String(day)]}
              disabled={fixed}
              onPress={() => d.toggle(day)}
              hitSlop={{ top: 4, bottom: 4 }}
              style={d.chipStyle(on)}
            >
              <AppText style={d.textStyle(on)}>{weekday[String(day)]}</AppText>
            </Pressable>
          );
        })}
      </View>
      {locked === undefined ? null : <AppText style={d.noteStyle}>{t.booking.dayLocked}</AppText>}
    </View>
  );
}
