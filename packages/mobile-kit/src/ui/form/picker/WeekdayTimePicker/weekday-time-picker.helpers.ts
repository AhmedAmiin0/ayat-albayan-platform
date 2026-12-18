import { setDayTime } from '@ab/schedule';
import { t } from '../../../../lib/i18n/i18n';
import { lessonDatesView } from './LessonDates';
import { nextGate } from './next-gate';
import { lessonDates, pickedBusy, spanOf, timesOf, withWeekdays } from './week-rows';
import type {
  DayRow,
  NextGate,
  PickerPlan,
  PickerView,
  WeekdayTimePickerProps,
} from './WeekdayTimePicker.types';

/** Fewer days than the plan spread the same lessons over more weeks (docs/75 call 4). */
const fewerLine = (most: number | null, count: number): string | null =>
  most !== null && count >= 1 && count < most ? t.booking.fewerDaysNote : null;

const isBusy = (dates: readonly string[]): boolean => dates.length > 0;

export function pickerPlan(p: WeekdayTimePickerProps): PickerPlan {
  const dates = lessonDates(p.days, p.course);
  const span = spanOf(dates, p.course.startsOn);
  const rows: DayRow[] = p.days.map((pick) => ({
    pick,
    times: timesOf(p.read.data, pick.weekday),
    firstDate: dates.find((one) => one.weekday === pick.weekday)?.date ?? null,
  }));
  const busy = new Map(
    rows.map((row): [number, string[]] => [row.pick.weekday, pickedBusy(row, span)]),
  );
  const loading = p.read.data === undefined && !p.read.failed;
  const teacherTz = p.read.data?.teacher_tz ?? null;
  const { blockBusy, usual, days, most } = p;
  const gate = nextGate({
    count: days.length,
    most,
    missing: days.filter((day) => day.time === null).length,
    busy: [...busy.values()].some(isBusy),
    blockBusy,
    loading,
  });
  return {
    rows,
    ctx: { tz: p.course.tz, teacherTz, viewer: p.viewer, blockBusy, usual, days, span, loading },
    fewer: fewerLine(most, days.length),
    dates: lessonDatesView({ dates, days, busy, cycle: p.viewer.cycle }),
    gate,
  };
}

const lineOf = (gate: NextGate, tone: NextGate['tone']): string | null =>
  gate.tone === tone ? gate.reason : null;

/** The picker's plan and its two writes: the toggled weekdays and one day's time. */
export function pickerView(p: WeekdayTimePickerProps): PickerView {
  const plan = pickerPlan(p);
  return {
    plan,
    weekdays: p.days.map((day) => day.weekday),
    setWeekdays: (weekdays) => p.onChange(withWeekdays(p.days, weekdays)),
    pick: (weekday, time) => p.onChange(setDayTime(p.days, weekday, time)),
    failed: p.read.failed && p.read.data === undefined,
    warn: lineOf(plan.gate, 'act'),
    error: lineOf(plan.gate, 'bad'),
  };
}
