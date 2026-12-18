/** The series' days, the moved lesson's own day always in. */
export const repeatDays = (fixed: number, days: readonly number[]): number[] => [
  ...new Set([fixed, ...days]),
];

/** A tapped day joins or leaves the series; the fixed day's box is disabled, so it stays. */
export function toggleRepeat(fixed: number, days: readonly number[], day: number): number[] {
  const all = repeatDays(fixed, days);
  return all.includes(day) ? all.filter((d) => d !== day) : [...all, day].sort((a, b) => a - b);
}
