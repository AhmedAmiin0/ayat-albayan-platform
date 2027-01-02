import type { StudentStatus } from '@ab/catalog';
import { owesMore } from '@ab/money';
import type { RenewalVerdict } from '@ab/shared';
import type { RenewalFacts } from '@/modules/finance/stripe/renewals/renewals.types';

type Check = (f: RenewalFacts) => boolean;

/** Anyone else never had a course, or left. */
const WITH_US: ReadonlySet<StudentStatus> = new Set([
  'active',
  'pending_renewal',
  'expired',
  'paused',
]);

/** A lesson of the finished package was taken back: it has one left again. */
export const cameBack: Check = (f) => f.finished.balance.remaining > 0;

export const hasLeft: Check = (f) => !WITH_US.has(f.student.status);

/** In the order the first one wins; anything a family could be written twice for comes first. */
const CHECKS: readonly (readonly [RenewalVerdict, Check])[] = [
  ['came_back', cameBack],
  ['renewed', (f) => f.after.some((p) => !owesMore(p))],
  ['left', hasLeft],
  ['already_written', (f) => f.written === 'this_child'],
  ['paused', (f) => f.paused],
  ['maybe_written', (f) => f.written === 'unclear'],
  ['unpaid_package', (f) => f.after.length > 0],
  ['owes', (f) => owesMore(f.finished)],
  ['sent_file', (f) => f.receiptWaiting],
  ['opted_out', (f) => f.optedOut],
  ['says_paid', (f) => f.said === 'paid'],
  ['said_no', (f) => f.said === 'no'],
  ['lesson_open', (f) => f.lessonOpen],
];

/** What the facts say; never not_ready or price, which its readers add. */
export const verdictOf = (facts: RenewalFacts): RenewalVerdict =>
  CHECKS.find(([, holds]) => holds(facts))?.[0] ?? 'send';
