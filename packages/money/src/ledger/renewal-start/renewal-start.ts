import type { SubscriptionStatus } from '@ab/catalog';
import { addCalendarDays } from '@ab/time';
import type { RenewalRefusal } from './renewal-start.schemas';
import type {
  RenewalStartInput,
  RenewalStartResult,
  RenewalTerms,
  StartPackage,
} from './renewal-start.types';

// A renewal starts after the student's current package (docs/65 DATA-5 owner decision): the
// server picks the day and refuses an overlap or a second identical open package.

const CURRENT: ReadonlySet<SubscriptionStatus> = new Set(['active', 'unpaid', 'paused']);

/** Still to be used: a live package with lessons left (a used-up or cancelled one is over). */
export const isCurrentPackage = (p: StartPackage): boolean =>
  CURRENT.has(p.status) && p.remaining > 0;

const sameTerms = (a: RenewalTerms, b: RenewalTerms): boolean =>
  a.package === b.package && a.duration === b.duration && a.lessons_total === b.lessons_total;

/** An unpaid package of the same terms that no lesson on the platform has touched yet. */
const isTwinOf =
  (terms: RenewalTerms) =>
  (p: StartPackage): boolean =>
    p.status === 'unpaid' && p.used_here === 0 && sameTerms(p, terms);

/** Without a known last day a package still holds its own first day. */
const dayAfter = (p: StartPackage): string => addCalendarDays(p.ends_on ?? p.starts_on, 1);

const latest = (days: readonly string[]): string | null => days.slice().sort().at(-1) ?? null;

const laterOf = (a: string, b: string | null): string => (b !== null && b > a ? b : a);

/** The current package that sets the floor: the one ending last. */
function blockingPackage(packages: readonly StartPackage[]): StartPackage | undefined {
  const byLastDay = (a: StartPackage, b: StartPackage) => dayAfter(b).localeCompare(dayAfter(a));
  return packages.filter(isCurrentPackage).slice().sort(byLastDay)[0];
}

/** The first day a new package may start on: the day after every current package, or null. */
export function renewalFloor(packages: readonly StartPackage[]): string | null {
  return latest(packages.filter(isCurrentPackage).map(dayAfter));
}

/** The server's day for a form that sent the default: after the current packages, never past. */
function defaultDay(input: RenewalStartInput, twins: readonly StartPackage[]): string {
  const others = input.packages.filter((p) => !twins.includes(p));
  return laterOf(input.today, renewalFloor(others));
}

/** The start the request asks for, resolved on the server (rule 22). */
function resolvedStart(input: RenewalStartInput, twins: readonly StartPackage[]): string {
  return input.startsOn === input.today ? defaultDay(input, twins) : input.startsOn;
}

interface StartFacts {
  startsOn: string;
  today: string;
  twin: StartPackage | undefined;
  floor: string | null;
  blocking: StartPackage | undefined;
  lessonsUsedBefore: number;
}

const refused = (
  code: RenewalRefusal,
  details: Record<string, string> = {},
): RenewalStartResult => ({ ok: false, code, details });

type Problem = (f: StartFacts) => RenewalStartResult | null;

/** The overlap's details: where to start, and which package is in the way, until when. */
function overlapDetails(f: StartFacts): Record<string, string> {
  const from = { from: laterOf(f.today, f.floor) };
  const b = f.blocking;
  return b ? { ...from, id: b.id, status: b.status, until: b.ends_on ?? b.starts_on } : from;
}

const PROBLEMS: readonly Problem[] = [
  (f) => (f.twin ? refused('duplicate_open_package', { id: f.twin.id }) : null),
  (f) =>
    f.floor !== null && f.startsOn < f.floor
      ? refused('renewal_overlaps_current', overlapDetails(f))
      : null,
  (f) => (f.floor !== null && f.lessonsUsedBefore > 0 ? refused('used_before_on_renewal') : null),
];

/**
 * The start day a new package is stored with, or why it is refused: 409 for an identical open
 * package on that day, 400 for a day before the current package ends or a used count on a renewal.
 */
export function renewalStart(input: RenewalStartInput): RenewalStartResult {
  const twins = input.packages.filter(isCurrentPackage).filter(isTwinOf(input.terms));
  const startsOn = resolvedStart(input, twins);
  const facts: StartFacts = {
    startsOn,
    today: input.today,
    twin: twins.find((p) => p.starts_on === startsOn),
    floor: renewalFloor(input.packages),
    blocking: blockingPackage(input.packages),
    lessonsUsedBefore: input.lessonsUsedBefore,
  };
  const problem = PROBLEMS.map((check) => check(facts)).find((r) => r !== null);
  return problem ?? { ok: true, startsOn };
}
