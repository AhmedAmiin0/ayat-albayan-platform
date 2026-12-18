import {
  salesWeeklySlotsQueryOptions,
  useServerNow,
  weeklySlotsQueryOptions,
} from '@ab/client-core';
import { call, t } from '@ab/mobile-kit';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import {
  coursePlanOf,
  firstLessonOn,
  planPicks,
  weeklyQuery,
} from '@/booking/course-days/course-days.helpers';
import type { CoursePlan } from '@/booking/course-days/course-days.types';
import { useBookingMode } from '@/booking/shared/booking-mode';
import { useViewerClock } from '@/core/lib/clock';
import { localDay } from '@/core/lib/money/format';
import type { CourseDaysStepProps, CourseDaysView } from './CourseDaysStep.types';

export function useCourseDaysStep(p: CourseDaysStepProps): CourseDaysView {
  const now = useServerNow().toISOString();
  const viewer = useViewerClock();
  const sales = useBookingMode() === 'sales';
  const [plan, setPlan] = useState<CoursePlan>(() => coursePlanOf(p.picks, p.tz, p.opens));
  const options = sales ? salesWeeklySlotsQueryOptions : weeklySlotsQueryOptions;
  const read = useQuery(options(call, weeklyQuery(p, plan.start)));
  const update = (next: CoursePlan) => {
    setPlan(next);
    p.onChange(planPicks(next, p.tz, now));
  };
  const startsOn = firstLessonOn(planPicks(plan, p.tz, now), p.tz, plan.start);
  return {
    start: {
      label: t.courseDays.startDate,
      day: plan.start,
      range: { min: p.opens },
      onChange: (start) => update({ ...plan, start }),
      note: t.courseDays.startHint.replace('{date}', localDay(p.opens)),
      testID: 'course-start-date',
    },
    picker: {
      days: plan.days,
      onChange: (days) => update({ ...plan, days }),
      most: p.most,
      read: { data: read.data, failed: read.isError, retry: () => void read.refetch() },
      course: { tz: p.tz, startsOn, lessonsTotal: p.lessonsTotal },
      viewer,
      blockBusy: p.blockBusy,
      usual: p.usual ?? null,
      next: { label: t.booking.next, onPress: p.onNext },
    },
  };
}
