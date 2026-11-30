import { counted } from '@ab/core';
import { View } from 'react-native';
import { zoneNote } from '@/core/lib/clock';
import { t, AppText, useTheme, FormLabel } from '@ab/mobile-kit';
import { MultiFooter } from '@/booking/trial/components/MultiFooter';
import { OtherTime } from '@/booking/other-time';
import { SlotDay } from './SlotDay';
import { SlotsStatus } from './SlotsStatus';
import type { SlotStepProps } from './SlotStep.types';
import { useSlotStep } from './use-slot-step';

/**
 * The slot step (R-SCH-06): the teacher's free starts over the next 7 days, by the viewer's day.
 * Each is a button with the viewer's time and the student's own; nothing is typed (rule 6). A
 * package picks one start per weekday (togglePick: the same one again removes it, another on that
 * day replaces it). Mounting again (after a clash) asks the API afresh from now (or `from`, when
 * later).
 */
export function SlotStep(props: SlotStepProps) {
  const { color } = useTheme();
  const { viewer, slots, days, picks, tap, startsOn, other, note, multi, tz } = useSlotStep(props);
  return (
    <View style={{ gap: 12 }}>
      <FormLabel required>{multi ? t.booking.pickDayTimes : t.booking.pickTime}</FormLabel>
      {multi?.need ? (
        <AppText style={{ ...note, color: color.ink }}>
          {counted(t.booking.pickNDays, multi.need)}
        </AppText>
      ) : null}
      <AppText style={note}>{zoneNote(viewer.tz)}</AppText>
      <SlotsStatus slots={slots} empty={days.length === 0} />
      {startsOn ? <FormLabel>{t.booking.startsOn}</FormLabel> : null}
      {days.map((day) => (
        <SlotDay
          key={day.date}
          {...{ day, tz, viewer, picks }}
          multi={Boolean(multi)}
          onPick={tap}
        />
      ))}
      {multi ? <MultiFooter multi={multi} tz={tz} /> : null}
      {props.onPickOther && !multi ? <OtherTime {...other} onPick={props.onPickOther} /> : null}
    </View>
  );
}
