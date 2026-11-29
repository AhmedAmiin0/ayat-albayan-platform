import { useState } from 'react';
import { freeSlotDays } from '../../../../lib/time/slots/slot-text';
import { type, useTheme } from '../../../../theme';
import type { WeekSlotsProps } from './WeekSlots.types';

export function useWeekSlots({ slots, viewer }: Pick<WeekSlotsProps, 'slots' | 'viewer'>) {
  const { color } = useTheme();
  const days = freeSlotDays(slots, viewer.tz);
  const [chosen, setChosen] = useState<string | null>(null);
  const day = days.find((d) => d.date === chosen) ?? days[0];
  const size = type.size.sm;
  const note = {
    fontFamily: type.ui[500],
    fontSize: size,
    lineHeight: type.lineHeight(size),
    color: color.ink2,
  };
  return { days, setChosen, day, note };
}
