/** Nobody is told of a lesson whose hour has come, the old one or the new one (docs/83 §5.7). */
export const isTold = (hours: readonly string[], now = new Date()): boolean =>
  hours.every((hour) => Date.parse(hour) > now.getTime());
