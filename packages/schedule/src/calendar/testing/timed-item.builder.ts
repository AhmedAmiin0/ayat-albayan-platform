import type { TimedItem } from '../week-layout.types';

/** A lesson of `minutes` from the instant `at` (ISO with its offset). */
export const aTimedItem = (id: string, at: string, minutes = 30): TimedItem => {
  const start = Date.parse(at);
  return {
    id,
    starts_at: new Date(start).toISOString(),
    ends_at: new Date(start + minutes * 60_000).toISOString(),
  };
};

/** Lessons at Riyadh wall times on one day: `['09:00', 30]` each. */
export const riyadhItems = (date: string, slots: readonly (readonly [string, number])[]) =>
  slots.map(([hhmm, minutes], i) => aTimedItem(`l${i + 1}`, `${date}T${hhmm}:00+03:00`, minutes));
