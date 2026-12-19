// The task and the foreground listener both get every call push, and Expo may deliver one twice:
// a ring id is acted on once. The native notification's tag dedupes again across processes.

const LIMIT = 50;
const seen: string[] = [];

/** True the first time this ring id comes (a ring or its cancel), false after. */
export function firstSight(ringId: string): boolean {
  if (seen.includes(ringId)) return false;
  seen.push(ringId);
  if (seen.length > LIMIT) seen.shift();
  return true;
}

/** Tests start from no ring seen. */
export function forgetRings(): void {
  seen.length = 0;
}
