import { useServerNow } from '@ab/client-core';
import type { CourseChangeView } from '@ab/shared';
import { Button, t, useClock, useViewerTz } from '@ab/web-kit';
import {
  CourseDaysPicker,
  type CoursePlan,
} from '@/features/teaching/booking/steps/slots/CourseDaysPicker';
import { picksReady } from './change-body';
import { changeAsk, changeFrame } from './change-plan';
import { currentDaysText } from './change-text';

export interface ChangePickerProps {
  view: CourseChangeView;
  plan: CoursePlan;
  onPlan: (plan: CoursePlan) => void;
  onNext: () => void;
  /** Back to the caller's screen; absent means none. */
  onBack?: (() => void) | undefined;
}

/** Unchanged days are refused by the server (400 no_change), which alone knows pending rules. */
export function ChangePicker({ view, plan, onPlan, onNext, onBack }: ChangePickerProps) {
  const clock = { ...useClock(), tz: useViewerTz() };
  const { course } = view;
  const now = useServerNow().toISOString();
  return (
    <div className="grid gap-4">
      <p className="rounded-md bg-sunk px-3.5 py-2.5 text-sm tabular-nums">
        {currentDaysText(course.days, course.tz, clock)}
      </p>
      <p className="text-xs text-ink-2">{t.booking.courseChange.changeHint}</p>
      <section className="grid gap-2">
        <h3 className="text-sm font-semibold">{t.booking.courseChange.pickNew}</h3>
        <CourseDaysPicker
          plan={plan}
          onPlan={onPlan}
          frame={changeFrame(course, { picks: plan.picks, now })}
          ask={changeAsk(view)}
        />
      </section>
      <div className="flex flex-wrap justify-end gap-2.5 border-t border-rule pt-4">
        {onBack && (
          <Button type="button" variant="ghost" onClick={onBack}>
            {t.booking.back}
          </Button>
        )}
        <Button type="button" disabled={!picksReady(course, plan.picks)} onClick={onNext}>
          {t.booking.next}
        </Button>
      </div>
    </div>
  );
}
