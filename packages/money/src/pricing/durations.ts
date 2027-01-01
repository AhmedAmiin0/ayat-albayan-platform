import {
  DEFAULT_DURATION,
  PRICING_DURATIONS,
  WEEKLY,
  WEEKLY_DURATIONS,
  type PackageId,
  type PricedPackage,
  type PricingDuration,
  type WeeklyDuration,
} from './catalog';

// Which lesson lengths each package is sold at (docs/08 §2): weekly alone has 90 minutes.

/** A package, or a custom lesson count ('custom' or undefined). */
type PackageChoice = PackageId | 'custom' | undefined;

const isWeekly = (id: PackageChoice): boolean => id === WEEKLY.id;

/** The lesson lengths a package or a custom count is sold at. */
export const durationsOf = (id: PackageChoice): readonly WeeklyDuration[] =>
  isWeekly(id) ? WEEKLY_DURATIONS : PRICING_DURATIONS;

/** The length a package opens on: 90 for weekly, 45 for the rest. */
export const defaultDurationOf = (id: PackageChoice): WeeklyDuration =>
  isWeekly(id) ? WEEKLY.duration : DEFAULT_DURATION;

/** A picker's value read back: a length the package is sold at, else its default. */
export const durationFromText = (id: PackageChoice, text: string): WeeklyDuration =>
  durationsOf(id).find((d) => String(d) === text) ?? defaultDurationOf(id);

/**
 * The length a picker opens on for a package sold before; 90 outside weekly opens on the default.
 * null = a length nothing is sold at: a person picks one, it is never replaced by the default.
 */
export function openingDuration(id: PackageChoice, minutes: number): WeeklyDuration | null {
  const known = WEEKLY_DURATIONS.some((d) => d === minutes);
  return known ? durationFromText(id, String(minutes)) : null;
}

/** A length every package and a custom count is priced at: 90 falls back to 45. */
export const tierDuration = (d: WeeklyDuration): PricingDuration =>
  PRICING_DURATIONS.find((x) => x === d) ?? DEFAULT_DURATION;

/** A package at a length it is sold at, for quote() and the pricing bodies. */
export function pricedPackage(tier: PackageId, duration: WeeklyDuration): PricedPackage {
  if (tier === WEEKLY.id) return { tier, duration };
  return { tier, duration: tierDuration(duration) };
}

/** Picking weekly opens on 90; any other package keeps the length when it has a price for it. */
export function durationAfterSwitch(s: {
  to: PackageChoice;
  duration: WeeklyDuration;
}): WeeklyDuration {
  return isWeekly(s.to) ? WEEKLY.duration : tierDuration(s.duration);
}
