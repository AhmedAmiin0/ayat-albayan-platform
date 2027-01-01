import type { PaperKindRule } from '@ab/shared';
import { vi } from 'vitest';
import type { PushService } from '@/common/push/push.service';
import type { StaffClock, StaffKindsRepo } from '@/modules/people/staff/records';
import type { PaperNoticesRepo, StaffEndingRow } from '@/modules/people/staff/papers/store';
import { StaffPaperReminders } from '@/modules/people/staff/papers/reminders/staff-paper-reminders';
import {
  contractKind,
  ID,
  identity,
  ruleOf,
} from '@/modules/people/staff/papers/tests/staff-papers.rows';

// Test-only: one run of the reminders over given people, and who was rung.

/** An identity paper reminds 30 and 7 days before its last day, 20 February. */
export const LAST = '2027-02-20';
export const KEY = `staff_paper_ends:${ID.paper}:${LAST}`;
export const OFFICE = `staff_ends:${LAST}`;
export const paper = {
  ...{ id: ID.paper, kind_id: identity.id, contract_id: null },
  ...{ valid_until: LAST, accepted_at: '2026-12-01T08:00:00.000Z' },
};
export const contract = { id: ID.contract, from_day: '2026-01-04', until_day: LAST };
const RULES = [ruleOf(identity), ruleOf(contractKind)];

export const one = (row: Partial<StaffEndingRow> = {}): StaffEndingRow => ({
  ...{ profile_id: ID.login, owner: { ended_on: null }, papers: [paper], contracts: [] },
  ...row,
});

interface Given {
  at?: string;
  people?: StaffEndingRow[];
  rules?: PaperKindRule[];
  told?: string[];
}

export function given({
  at = '2027-01-21T09:00',
  people = [one()],
  rules = RULES,
  told = [],
}: Given) {
  const notices = {
    ending: vi.fn<PaperNoticesRepo['ending']>(async () => people),
    holders: vi.fn<PaperNoticesRepo['holders']>(async () => [ID.admin]),
    told: vi.fn<PaperNoticesRepo['told']>(async () => new Set(told)),
  };
  const push = { notifyProfiles: vi.fn<PushService['notifyProfiles']>(async () => undefined) };
  const kinds = { all: vi.fn<StaffKindsRepo['all']>(async () => rules) };
  const clock = { read: async () => ({ now: new Date(`${at}:00+03:00`), tz: 'Asia/Riyadh' }) };
  const reminders = new StaffPaperReminders(
    notices as unknown as PaperNoticesRepo,
    kinds as unknown as StaffKindsRepo,
    clock as unknown as StaffClock,
    push as unknown as PushService,
  );
  const rung = async () => {
    await reminders.run();
    return push.notifyProfiles.mock.calls.map(([event]) => [event.subject, event.profileIds]);
  };
  return { reminders, notices, push, kinds, rung };
}

export const both = (days: number) => [
  [`${OFFICE}:${days}`, [ID.admin]],
  [`${KEY}:${days}`, [ID.login]],
];
export const bellKey = (subject: string, id: string) => `meeting_invite:${subject}:${id}`;
