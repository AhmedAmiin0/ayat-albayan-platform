import type { StudentStatus } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import { verdictOf } from '@/modules/finance/stripe/renewals/plan/verdict';
import {
  aPackage,
  someFacts,
  withLeft,
} from '@/modules/finance/stripe/renewals/tests/renewal.builder';

const next = (over: Parameters<typeof aPackage>[0] = {}) => aPackage({ id: 'next', ...over });
const unpaid = next({ paid: 0 });
const student = (status: StudentStatus) => ({ ...someFacts().student, status });

describe('verdictOf: what the facts of a finished package say', () => {
  it('send, when nothing is in the way', () => {
    expect(verdictOf(someFacts())).toBe('send');
  });

  it.each([
    ['came_back', { finished: withLeft(1) }],
    ['renewed', { after: [next()] }],
    ['left', { student: student('churned') }],
    ['already_written', { written: 'this_child' }],
    ['paused', { paused: true }],
    ['maybe_written', { written: 'unclear' }],
    ['unpaid_package', { after: [unpaid] }],
    ['owes', { finished: aPackage({ paid: 119.5 }) }],
    ['sent_file', { receiptWaiting: true }],
    ['opted_out', { optedOut: true }],
    ['says_paid', { said: 'paid' }],
    ['said_no', { said: 'no' }],
    ['lesson_open', { lessonOpen: true }],
  ] as const)('%s', (verdict, facts) => {
    expect(verdictOf(someFacts(facts))).toBe(verdict);
  });

  it('takes the first that fits, in the order of the checks', () => {
    const all = {
      finished: withLeft(1, { paid: 0 }),
      after: [next()],
      student: student('churned'),
      paused: true,
      receiptWaiting: true,
    };
    expect(verdictOf(someFacts(all))).toBe('came_back');
    expect(verdictOf(someFacts({ ...all, finished: aPackage({ paid: 0 }) }))).toBe('renewed');
    const open = { ...all, finished: aPackage({ paid: 0 }), after: [unpaid] };
    expect(verdictOf(someFacts(open))).toBe('left');
    expect(verdictOf(someFacts({ ...open, student: student('active') }))).toBe('paused');
  });

  it('a lesson past the package is still its end', () => {
    expect(verdictOf(someFacts({ finished: withLeft(-1) }))).toBe('send');
  });

  it('renewed by any later package that is paid in full', () => {
    expect(verdictOf(someFacts({ after: [unpaid, next()] }))).toBe('renewed');
    expect(verdictOf(someFacts({ after: [next({ paid: 119 })] }))).toBe('unpaid_package');
  });

  it.each([
    ['new', 'left'],
    ['trial', 'left'],
    ['pending_subscription', 'left'],
    ['active', 'send'],
    ['pending_renewal', 'send'],
    ['expired', 'send'],
    ['paused', 'send'],
    ['churned', 'left'],
  ] as const)('a student who is %s: %s', (status, verdict) => {
    expect(verdictOf(someFacts({ student: student(status) }))).toBe(verdict);
  });
});
