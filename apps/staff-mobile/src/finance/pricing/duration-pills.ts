import {
  DEFAULT_DURATION,
  durationAfterSwitch,
  durationsOf,
  WEEKLY_DURATIONS,
  type WeeklyDuration,
} from '@ab/money';
import { t } from '@ab/mobile-kit';
import type { PlanChoice } from './selection';

// Pill values are strings; weekly alone has a 90-minute lesson (docs/08 §2).

/** A duration pill's value read back as minutes. */
export const minutesOf = (text: `${WeeklyDuration}`): WeeklyDuration =>
  WEEKLY_DURATIONS.find((d) => `${d}` === text) ?? DEFAULT_DURATION;

/** The lengths a plan is sold at, as pills. */
export const durationPills = (plan: PlanChoice) =>
  durationsOf(plan).map((d) => {
    const value = `${d}` as const;
    return { value, label: t.pricing.durations[value] };
  });

/** A new plan with a length it is sold at: weekly opens on 90. */
export const planPatch = (plan: PlanChoice, duration: `${WeeklyDuration}`) => ({
  plan,
  duration: `${durationAfterSwitch({ to: plan, duration: minutesOf(duration) })}` as const,
});

/** The same while no length is chosen: it stays open until a person picks one. */
export const openPlanPatch = (plan: PlanChoice, duration: `${WeeklyDuration}` | null) =>
  duration === null ? { plan, duration } : planPatch(plan, duration);
