import { pickHero, type Hero as CoreHero } from '@ab/client-core';
import { zonedFieldsIn } from '@ab/time';
import { applyFilter, type TodayFilter } from './timeline';
import type { TodayLesson } from './today-lesson';

// Hero, rest and ended fold of the day (docs/29); pure.

type GreetingPart = 'morning' | 'afternoon' | 'evening' | 'night';

/**
 * The part of the day by the local clock (never «Good morning» at 3:36): morning
 * 04:00–11:59 (about dawn), afternoon 12:00–16:59, evening 17:00–21:59, night 22:00–03:59.
 */
const PART_FROM: readonly (readonly [number, GreetingPart])[] = [
  [22, 'night'],
  [17, 'evening'],
  [12, 'afternoon'],
  [4, 'morning'],
];

export function greetingPart(now: Date, tz: string): GreetingPart {
  const { hour } = zonedFieldsIn(now, tz);
  return PART_FROM.find(([from]) => hour >= from)?.[1] ?? 'night';
}

/** Null when the name is missing or blank. */
export function firstName(fullName: unknown): string | null {
  return typeof fullName === 'string' ? (fullName.trim().split(/\s+/)[0] || null) : null;
}

// pickHero lives in client-core (docs/48 PR1): web and mobile pick the same hero.
export { pickHero };
export type Hero<L extends TodayLesson = TodayLesson> = CoreHero<L>;

const ended = (l: TodayLesson, at: number) => Date.parse(l.ends_at) <= at;

interface TodayPlan<L extends TodayLesson> {
  /** Only under the all filter; a column filter shows the hero among the rows. */
  hero: Hero<L> | null;
  /** Not ended and not the hero, under the filter. */
  rest: L[];
  /** Ended today (any shown status), under the filter: folded into one quiet row. */
  ended: L[];
  /** Nothing left today (no hero, nothing ahead) though the day had lessons. */
  quiet: boolean;
}

/** `lessons`: the day's visible lessons (visibleLessons), earliest first. */
export function todayPlan<L extends TodayLesson>(
  lessons: readonly L[],
  filter: TodayFilter,
  now: Date,
): TodayPlan<L> {
  const at = now.getTime();
  const hero = filter === 'all' ? pickHero(lessons, now) : null;
  const shown = applyFilter(lessons, filter);
  const rest = shown.filter((l) => !ended(l, at) && l.id !== hero?.lesson.id);
  const left = lessons.some((l) => !ended(l, at));
  return {
    hero,
    rest,
    ended: shown.filter((l) => ended(l, at)),
    quiet: lessons.length > 0 && !left,
  };
}
