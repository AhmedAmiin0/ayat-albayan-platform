import type { Tables } from '@ab/db';
import type { RenewalRow } from '@/modules/finance/stripe/renewals/renewals.types';
import type { FamilyMessage } from '@/modules/finance/stripe/renewals/store/store.types';
import type { BalanceRow } from '@/modules/finance/subscriptions/money/balance.repo';
import {
  payWorld,
  type PayWorld,
} from '@/modules/finance/stripe/renewals/pay/tests/pay-world.fakes';
import {
  CHILD,
  FINISHED_ID,
  GUARDIAN_ID,
  PHONE,
  renewalRow,
} from '@/modules/finance/stripe/testing/renewal.fakes';
import type { stripeApp } from '@/modules/finance/stripe/testing/stripe-app.fakes';
import { STUDENT_ID, subRow } from '@/modules/finance/subscriptions/money/tests/money.fakes';

export type Harness = Pick<Awaited<ReturnType<typeof stripeApp>>, 'app' | 'm' | 's'>;
export type StoredMessage = FamilyMessage & Pick<Tables<'messages'>, 'error_text' | 'expires_at'>;

/** When the last lesson ended, one hour before the package was found finished. */
const ENDED_AT = '2027-01-04T08:00:00Z';
export const FOUND_AT = '2027-01-04T09:00:00Z';

const student = { id: STUDENT_ID, code: 'AB-0183', name: CHILD };
/** The finished package: 4 lessons of 90 minutes for 145 SAR, paid. */
export const FINISHED = subRow({
  ...{ id: FINISHED_ID, student, status: 'active' },
  ...{ starts_on: '2026-12-01', created_at: '2026-12-01T09:00:00Z' },
});

/** One child of one family, as every read of the job finds it. */
export const FAMILY = {
  id: STUDENT_ID,
  name: CHILD,
  status: 'active' as const,
  guardian: { id: GUARDIAN_ID, tz: 'Asia/Riyadh', phone_e164: PHONE },
};

const RULE = { channels: ['whatsapp'], timing: null, number_id: null } as const;

/** What the tables hold, and what an admin switched on. */
export interface JoinedWorld extends PayWorld {
  rows: RenewalRow[];
  messages: StoredMessage[];
  /** Paid so far, by package. */
  paid: Map<string, number>;
  isLinkMade: boolean;
  rule: typeof RULE & { enabled: boolean };
  switches: { open: boolean; automaticOn: boolean };
}

const blank = (now: Date): StoredMessage => ({
  ...{ id: `m-${now.getTime()}`, direction: 'inbound', status: 'delivered', phone_e164: PHONE },
  ...{ line: 'notifications', created_at: now.toISOString(), body: null, dedup_key: null },
  ...{ template_key: null, template_params: null, created_by: null, sent_by_teacher_id: null },
  ...{ error_code: null, error_text: null, expires_at: null, lesson_id: null },
  ...{ media_mime: null, media_name: null, interactive_payload: null },
});

/** A family that just finished its package: nothing was written, and no link was made. */
export function joinedWorld({ m, s }: Omit<Harness, 'app'>): JoinedWorld {
  const world = Object.assign(payWorld(m, s), {
    rows: [renewalRow({ found_at: FOUND_AT, changed_at: FOUND_AT })],
    messages: [],
    paid: new Map([[FINISHED_ID, FINISHED.price]]),
    isLinkMade: false,
    rule: { ...RULE, enabled: true },
    switches: { open: true, automaticOn: true },
  });
  world.packages.push({ ...FINISHED });
  m.subs.paid.mockImplementation(async () => world.paid);
  m.balances.forSubscriptions.mockImplementation(async () => new Map([[FINISHED_ID, USED_UP]]));
  return world;
}

const USED_UP: BalanceRow = {
  ...{ subscription_id: FINISHED_ID, student_id: STUDENT_ID, is_last: true, remaining: 0 },
  ...{ lessons_total: 4, lessons_used: 4, ended_at: ENDED_AT, projected_end_at: null },
};

/** The family writes something now, on the number our messages come from. */
export function familyWrites(w: JoinedWorld, body: string): void {
  w.messages.push({ ...blank(new Date()), body });
}

/** Queues a message as the database does: one row per key. */
export function queued(w: JoinedWorld, row: Partial<StoredMessage>): number {
  if (w.messages.some((m) => m.dedup_key === row.dedup_key)) return 0;
  w.messages.push({ ...blank(new Date()), ...row });
  return 1;
}

/** What became of the message under this kind of key. */
export function arrives(w: JoinedWorld, prefix: string, patch: Partial<StoredMessage>): void {
  const sent = w.messages.find((m) => m.dedup_key === `${prefix}${FINISHED_ID}`);
  if (!sent) throw new Error(`no message ${prefix} was queued`);
  Object.assign(sent, patch);
}
