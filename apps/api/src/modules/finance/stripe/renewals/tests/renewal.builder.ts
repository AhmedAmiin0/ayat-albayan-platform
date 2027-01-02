import type { ChargeQuote, SubscriptionView } from '@ab/money';
import type {
  Answer,
  RenewalFacts,
  RenewalRow,
  StepInput,
} from '@/modules/finance/stripe/renewals/renewals.types';

/** Noon in Riyadh, two days after the last lesson of aPackage(). */
export const NOW = new Date('2027-01-10T09:00:00Z');
export const ago = (hours: number): string =>
  new Date(NOW.getTime() - hours * 3_600_000).toISOString();

const STUDENT = { id: 'student-1', code: 'AB-0001', name: 'Sara Omar' };

/** The quote the package was sold with, as price_source keeps it. */
const SOLD = { package: 'starter', lessons: 8, duration: 45, discount: 0, country: 'SA' };

/** A finished package: 8 lessons for 120 SAR, paid in full, nothing left. */
export function aPackage(over: Partial<SubscriptionView> = {}): SubscriptionView {
  const id = over.id ?? 'finished';
  return {
    id,
    student: STUDENT,
    package: '8',
    duration: 45,
    lessons_total: 8,
    price: 120,
    currency: 'SAR',
    fx_rate: null,
    fx_date: null,
    price_source: SOLD,
    starts_on: '2026-12-01',
    status: 'unpaid',
    renews_on: null,
    notes: null,
    paid: 120,
    balance: {
      subscription_id: id,
      lessons_total: 8,
      lessons_used: 8,
      remaining: 0,
      ended_at: ago(48),
      projected_end_at: null,
    },
    created_at: '2026-12-01T08:00:00Z',
    ...over,
  };
}

/** aPackage() with this many lessons left. */
export const withLeft = (remaining: number, over: Partial<SubscriptionView> = {}) => {
  const made = aPackage(over);
  return { ...made, balance: { ...made.balance, remaining, lessons_used: 8 - remaining } };
};

/** What aPackage() costs today: the same. */
export const aQuote = (over: Partial<ChargeQuote> = {}): ChargeQuote => ({
  package: 'starter',
  lessons: 8,
  duration: 45,
  country: 'SA',
  currency: 'SAR',
  price: 120,
  students: 1,
  total: 120,
  discount: 0,
  afterDiscount: 120,
  perLesson: 15,
  insteadOf: null,
  savingsPct: null,
  popular: false,
  featured: false,
  fx: null,
  ...over,
});

/** A family that finished aPackage() and did nothing since. */
export const someFacts = (over: Partial<RenewalFacts> = {}): RenewalFacts => ({
  student: { id: STUDENT.id, name: STUDENT.name, status: 'active' },
  guardian: { id: 'guardian-1', tz: 'Asia/Riyadh', phones: ['+966500000001'] },
  finished: aPackage(),
  after: [],
  own: null,
  paused: false,
  lessonOpen: false,
  optedOut: false,
  receiptWaiting: false,
  written: null,
  said: null,
  staffWrote: false,
  ...over,
});

/** A row found three hours ago that nothing was done about yet. */
export const aRow = (over: Partial<RenewalRow> = {}): RenewalRow => ({
  subscription_id: 'finished',
  state: 'waiting',
  why: null,
  link_id: null,
  told_why: null,
  found_at: ago(3),
  changed_at: ago(3),
  ...over,
});

/** By day, everything on, nothing in the way: `waiting` with nothing sent. */
export const aStep = (over: Partial<StepInput> = {}): StepInput => ({
  row: aRow(),
  facts: someFacts(),
  verdict: 'send',
  link: null,
  sent: { link: null, notice: null, reply: null },
  isLinkQueued: false,
  answer: null,
  mode: 'on',
  now: NOW,
  ...over,
});

/** An open link with days left. */
export const aLink = (over: Partial<NonNullable<StepInput['link']>> = {}) => ({
  status: 'open',
  expires_at: ago(-100),
  processing: false,
  ...over,
});

/** The family writes some text on the notifications number, five minutes ago. */
export const aText = (over: Partial<Extract<Answer, { kind: 'text' }>> = {}) => ({
  kind: 'text' as const,
  phone: '+966500000001',
  line: 'notifications' as const,
  at: ago(0.08),
  ...over,
});
