/** Adds or removes `day`, keeping the days sorted (Sunday is 0). */
export const toggleDay = (value: readonly number[], day: number): number[] =>
  value.includes(day) ? value.filter((d) => d !== day) : [...value, day].sort((a, b) => a - b);
