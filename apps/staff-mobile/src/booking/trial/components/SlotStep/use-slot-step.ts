import { togglePick } from '@ab/schedule';
import { useState } from 'react';
import { freeSlotDays, type, useTheme } from '@ab/mobile-kit';
import { useViewerClock } from '@/core/lib/clock';
import { useSlots } from '@/booking/shared/queries';
import { slotWindow, windowStart } from '@/booking/shared/slots';
import { excludeParams } from './exclude-params';
import type { SlotStepProps, SlotStepView } from './SlotStep.types';

export function useSlotStep(props: SlotStepProps): SlotStepView {
  const { teacherId, tz, durationMin, onPick, multi, from, exclude, excludeLessonId } = props;
  const { color } = useTheme();
  const viewer = useViewerClock();
  const [now] = useState(() => new Date());
  const slots = useSlots({
    teacherId,
    ...slotWindow(windowStart(now, from)),
    durationMin,
    ...excludeParams(exclude, excludeLessonId),
  });
  const days = slots.data ? freeSlotDays(slots.data.slots, viewer.tz) : [];
  const tap = (slot: string) =>
    multi ? multi.onChange(togglePick({ picks: multi.picks, slot, tz })) : onPick?.(slot);
  const startsOn = days.length > 0 && !multi;
  const other = { teacherId, tz, durationMin, ...excludeParams(exclude, excludeLessonId) };
  const note = { fontFamily: type.ui[500], fontSize: type.size.sm, color: color.ink2 };
  const picks = multi?.picks ?? [];
  return { viewer, slots, days, picks, tap, startsOn, other, note, multi, tz };
}
