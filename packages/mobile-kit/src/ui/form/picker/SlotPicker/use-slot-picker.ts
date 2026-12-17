import { t } from '../../../../lib/i18n/i18n';
import { whenText } from '../../../../lib/time/slots/slot-text';
import { weekLabel } from '../../../../lib/time/slots/week';
import { useNoteStyle } from '../use-note-style';
import type { SlotPickerProps } from './SlotPicker.types';

export function useSlotPicker({ week, tz, viewer, value }: SlotPickerProps) {
  const note = useNoteStyle();
  const picked = value && t.booking.picked.replace('{when}', whenText(value, tz, viewer));
  return {
    week,
    note,
    line: picked || t.lessons.newTimeHint,
    label: weekLabel(week.week),
    current: week.week === week.thisWeek,
    canPrev: week.week > week.thisWeek,
  };
}
