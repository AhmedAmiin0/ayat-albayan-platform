import { setDayTime, toggleDay } from '@ab/schedule';
import type { PartOfDay } from '@ab/schedule';
import { useId, useState } from 'react';
import { useViewerTz } from '@ab/web-kit/lib/viewer-tz';
import type {
  RowView,
  WeekdayTimePickerProps,
  WeekdayTimePickerView,
} from './WeekdayTimePicker.types';
import { lessonDates, lessonsOf, spanOf } from './lessons.helpers';
import { rowData } from './rows.helpers';
import { ANY_DAYS, dayStatus, daysHint, missingOf, nextOpen } from './weekday-time-picker.helpers';

export function useWeekdayTimePicker(p: WeekdayTimePickerProps): WeekdayTimePickerView {
  const name = useId();
  const viewerTz = useViewerTz();
  const [open, setOpen] = useState<number | null>(null);
  const [parts, setParts] = useState<Partial<Record<number, PartOfDay>>>({});
  const [refused, setRefused] = useState(false);
  const { days, course, blockBusy } = p;
  const dates = lessonDates(days, course);
  const span = spanOf(course, dates);
  const ctx = { days, read: p.read.data, course, span, blockBusy, open, parts, name, viewerTz };
  const toggle = (weekday: number) => {
    const next = toggleDay(days, weekday, p.most ?? ANY_DAYS);
    setRefused(next.refused === 'most');
    if (next.refused) return;
    setOpen(nextOpen({ before: days, after: next.days, weekday, open }));
    p.onDays(next.days);
  };
  const rows: RowView[] = days.map((day) => ({
    key: String(day.weekday),
    props: {
      ...rowData(ctx, day),
      onOpen: () => setOpen(open === day.weekday ? null : day.weekday),
      onPart: (part: PartOfDay) => setParts({ ...parts, [day.weekday]: part }),
      onTime: (time: string) => p.onDays(setDayTime(days, day.weekday, time)),
    },
  }));
  const blocked = rows.some((row) => row.props.status.tone === 'bad');
  return {
    weekdays: days.map((day) => day.weekday),
    toggle,
    hint: daysHint(p.most),
    status: dayStatus(refused, p.most, days.length),
    loading: p.read.data === undefined && !p.read.isError,
    failed: p.read.isError,
    retry: p.read.onRetry,
    rows,
    lessons: lessonsOf(ctx, dates),
    missing: missingOf({ days, most: p.most, blocked }),
  };
}
