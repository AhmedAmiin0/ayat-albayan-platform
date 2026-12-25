import { calendarDaysBetween, localDateIn } from '@ab/time';
import { hasLeft, type AcademyClock } from '../last-day';
import { isAccepted } from '../paper-state';
import type { PaperKindRule } from '../papers-chip';
import type { DueReminder, RemindInput } from './reminders-due.types';

type Ending = Pick<DueReminder, 'about' | 'id'> & {
  last_day: string | null;
  /** The kind whose reminder days it follows. */
  kind: PaperKindRule | undefined;
};

/** A contract reminds for itself, so its paper does not do so a second time. */
const papersOf = ({ papers, kinds }: RemindInput): Ending[] =>
  papers
    .filter((paper) => isAccepted(paper) && paper.contract_id === null)
    .map(({ id, kind_id, valid_until }) => ({
      about: 'paper',
      id,
      last_day: valid_until,
      kind: kinds.find((kind) => kind.id === kind_id),
    }));

const contractsOf = ({ contracts, kinds }: RemindInput, today: string): Ending[] =>
  contracts
    .filter((contract) => contract.from_day <= today)
    .map(({ id, until_day }) => ({
      about: 'contract',
      id,
      last_day: until_day,
      kind: kinds.find((kind) => kind.key === 'contract'),
    }));

/** A run missed on the last day is caught up for a week; an older end is only shown in the list. */
const CATCH_UP_DAYS = 7;

/** The latest reminder day already reached. */
const reachedDays = (remindDays: readonly number[], daysLeft: number): number[] =>
  [...remindDays, 0]
    .filter((day) => daysLeft >= -CATCH_UP_DAYS && day >= daysLeft)
    .sort((a, b) => a - b)
    .slice(0, 1);

function dueOf({ about, id, last_day, kind }: Ending, today: string): DueReminder[] {
  if (last_day === null || !kind?.active) return [];
  return reachedDays(kind.remind_days, calendarDaysBetween(today, last_day)).map((days) => ({
    about,
    id,
    last_day,
    days,
    key: `staff_${about}_ends:${id}:${last_day}:${days}`,
  }));
}

/**
 * The reminders of one person that are due today, at most one a paper or contract (docs/81 §6).
 * A run missed on a reminder day is caught up by the next one: the key stays the same until the
 * next reminder day, and that of the last day for the week after it. The last day stands in it
 * too: a contract that ends on another day than before is told again, on whatever day that is.
 */
export function remindersDue(input: RemindInput, clock: AcademyClock): DueReminder[] {
  const today = localDateIn(clock.now, clock.tz);
  if (hasLeft(input.owner, clock)) return [];
  return [...papersOf(input), ...contractsOf(input, today)].flatMap((ending) =>
    dueOf(ending, today),
  );
}
