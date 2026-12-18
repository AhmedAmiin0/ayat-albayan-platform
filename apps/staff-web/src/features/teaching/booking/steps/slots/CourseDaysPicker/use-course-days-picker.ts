import { useServerNow } from '@ab/client-core';
import { wallParts } from '@ab/schedule';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { dateLabel, t } from '@ab/web-kit';
import { weeklySlotsQuery } from '@/features/teaching/booking/api';
import { useBookingMode } from '@/features/teaching/booking/mode';
import type {
  CourseDaysPickerProps,
  CourseDaysPickerView,
  PickerState,
} from './CourseDaysPicker.types';
import { floorOf, planOf, stateOf, weeklyInput } from './course-days-picker.helpers';

export function useCourseDaysPicker(p: CourseDaysPickerProps): CourseDaysPickerView {
  const mode = useBookingMode();
  const now = useServerNow();
  const { frame } = p;
  const floor = floorOf(frame, wallParts(now.toISOString(), frame.tz).date);
  const [state, setState] = useState(() => stateOf(p.plan, frame, floor));
  const read = useQuery(weeklySlotsQuery(weeklyInput(p.ask, frame, state.startsOn), mode));
  const change = (next: PickerState) => {
    setState(next);
    p.onPlan(planOf(next, frame.tz, now));
  };
  const [first] = planOf(state, frame.tz, now).picks;
  const startsOn = first === undefined ? state.startsOn : wallParts(first, frame.tz).date;
  return {
    start: {
      value: state.startsOn,
      min: floor,
      hint: t.courseDays.startHint.replace('{date}', dateLabel(floor)),
      onChange: (value) => change({ ...state, startsOn: value < floor ? floor : value }),
    },
    picker: {
      days: state.days,
      onDays: (days) => change({ ...state, days }),
      most: frame.perWeek,
      read: { data: read.data, isError: read.isError, onRetry: () => void read.refetch() },
      course: { tz: frame.tz, startsOn, lessonsTotal: frame.lessonsTotal, usual: frame.usual },
      blockBusy: mode === 'sales',
    },
  };
}
