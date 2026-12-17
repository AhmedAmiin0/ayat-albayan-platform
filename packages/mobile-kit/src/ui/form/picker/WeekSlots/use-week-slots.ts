import { useState } from 'react';
import { freeSlotDays } from '../../../../lib/time/slots/slot-text';
import { useNoteStyle } from '../use-note-style';
import type { WeekSlotsProps } from './WeekSlots.types';

export function useWeekSlots({ slots, viewer }: Pick<WeekSlotsProps, 'slots' | 'viewer'>) {
  const note = useNoteStyle();
  const days = freeSlotDays(slots, viewer.tz);
  const [chosen, setChosen] = useState<string | null>(null);
  const day = days.find((d) => d.date === chosen) ?? days[0];
  const pills = days.map((d) => ({ value: d.date, label: d.label }));
  return { pills, setChosen, day, note };
}
