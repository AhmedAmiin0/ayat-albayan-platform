import { lastDayState } from './last-day';
import type { AcademyClock } from './last-day.types';

/** From the day after the last day of work; on that day the person still works. */
export const hasLeft = (person: { ended_on: string | null }, clock: AcademyClock): boolean =>
  lastDayState(person.ended_on, [], clock).state === 'ended';
