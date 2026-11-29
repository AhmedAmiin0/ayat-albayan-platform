import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { zoneNote } from '../../../../lib/time/slots/slot-text';
import { FilterPills } from '../../FilterPills';
import { FormLabel } from '../../FormLabel';
import { AppText } from '../../../primitives/AppText';
import { SlotButton } from '../SlotButton';
import type { WeekSlotsProps } from './WeekSlots.types';
import { useWeekSlots } from './use-week-slots';

/** The week's days with free starts (pills), then the chosen day's free starts. */
export function WeekSlots({ slots, tz, viewer, value, onPick }: WeekSlotsProps) {
  const { days, setChosen, day, note } = useWeekSlots({ slots, viewer });
  if (!day) return <AppText style={note}>{t.reschedule.noSlots}</AppText>;
  return (
    <>
      <FormLabel>{t.reschedule.pickDay}</FormLabel>
      <FilterPills
        items={days.map((d) => ({ value: d.date, label: d.label }))}
        value={day.date}
        onChange={setChosen}
        accessibilityLabel={t.reschedule.pickDay}
        role="radiogroup"
      />
      <FormLabel>{t.booking.freeSlots}</FormLabel>
      <AppText style={note}>{zoneNote(viewer.tz)}</AppText>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t.booking.freeSlots}
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}
      >
        {day.slots.map((slot) => (
          <SlotButton
            key={slot.starts_at}
            startsAt={slot.starts_at}
            tz={tz}
            viewer={viewer}
            selected={slot.starts_at === value}
            onPick={onPick}
          />
        ))}
      </View>
    </>
  );
}
