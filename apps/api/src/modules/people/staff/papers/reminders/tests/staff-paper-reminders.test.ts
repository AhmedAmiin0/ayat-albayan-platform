import ar from '@ab/shared/i18n/ar.json';
import type { PaperKindRule } from '@ab/shared';
import { describe, expect, it, vi } from 'vitest';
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

/** An identity paper reminds 30 and 7 days before its last day, 20 February. */
const LAST = '2027-02-20';
const KEY = `staff_paper_ends:${ID.paper}`;
const paper = {
  ...{ id: ID.paper, kind_id: identity.id, contract_id: null },
  ...{ valid_until: LAST, accepted_at: '2026-12-01T08:00:00.000Z' },
};
const contract = { id: ID.contract, from_day: '2026-01-04', until_day: LAST };
const RULES = [ruleOf(identity), ruleOf(contractKind)];

const one = (row: Partial<StaffEndingRow> = {}): StaffEndingRow => ({
  ...{ profile_id: ID.login, owner: { ended_on: null }, papers: [paper], contracts: [] },
  ...row,
});

interface Given {
  at?: string;
  people?: StaffEndingRow[];
  rules?: PaperKindRule[];
  told?: string[];
}

function given({ at = '2027-01-21T09:00', people = [one()], rules = RULES, told = [] }: Given) {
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

const BOTH = [ID.admin, ID.login];
const bellKey = (subject: string, id: string) => `meeting_invite:${subject}:${id}`;

describe('StaffPaperReminders: when a paper or contract ends', () => {
  it.each([
    ['on the first reminder day', '2027-01-21T09:00', '2027-01-21'],
    ['the day after a missed run, under the same key', '2027-01-22T09:00', '2027-01-21'],
    ['on the next reminder day', '2027-02-13T09:00', '2027-02-13'],
    ['on the last day', `${LAST}T09:00`, LAST],
    ['within the week after it', '2027-02-26T09:00', LAST],
  ])('rings the holders and the person %s', async (_label, at, day) => {
    expect(await given({ at }).rung()).toEqual([[`${KEY}:${day}`, BOTH]]);
  });

  it.each([
    ['before the first reminder day', { at: '2027-01-20T09:00' }],
    ['a week after the last day', { at: '2027-02-28T09:00' }],
    ['for a kind that is switched off', { rules: [{ ...ruleOf(identity), active: false }] }],
    ['for somebody who has left', { people: [one({ owner: { ended_on: '2027-01-20' } })] }],
    ['for a paper that waits', { people: [one({ papers: [{ ...paper, accepted_at: null }] })] }],
  ])('rings nobody %s', async (_label, case_) => {
    expect(await given(case_).rung()).toEqual([]);
  });

  it('counts the day of the academy, not of UTC', async () => {
    const { reminders, notices } = given({ at: '2027-01-21T09:00' });
    await reminders.run();
    const [days] = notices.ending.mock.calls[0] ?? [];
    expect(days).toEqual({ from: '2026-12-21', until: '2028-01-22' });
  });

  it('reminds of a contract by the days of its kind, and tells only the office of a person without a login', async () => {
    const people = [one({ profile_id: null, papers: [], contracts: [contract] })];
    const at = '2026-12-22T09:00';
    const key = `staff_contract_ends:${ID.contract}:2026-12-22`;
    expect(await given({ at, people }).rung()).toEqual([[key, [ID.admin]]]);
  });
});

describe('StaffPaperReminders: what a notice says and to whom', () => {
  it('opens the papers and names neither the person nor the kind', async () => {
    const { reminders, push } = given({});
    await reminders.run();
    const [event] = push.notifyProfiles.mock.calls[0] ?? [];
    expect(event).toMatchObject({
      ...{ kind: 'meeting_invite', vars: {}, data: { open: 'staff_papers' } },
      wording: ar.hr.papers.reminder,
    });
    expect(JSON.stringify(event)).not.toContain(identity.name_ar);
  });

  it('rings a holder once for their own paper', async () => {
    const people = [one({ profile_id: ID.admin })];
    expect(await given({ people }).rung()).toEqual([[`${KEY}:2027-01-21`, [ID.admin]]]);
  });

  it('leaves out who was told, and asks for all of them at once', async () => {
    const subject = `${KEY}:2027-01-21`;
    const told = given({ told: [bellKey(subject, ID.admin)] });
    expect(await told.rung()).toEqual([[subject, [ID.login]]]);
    const asked = BOTH.map((id) => bellKey(subject, id));
    expect(told.notices.told).toHaveBeenCalledExactlyOnceWith(asked);
    const everybody = given({ told: asked });
    expect(await everybody.rung()).toEqual([]);
  });

  it('waits for the morning of the academy and reads nothing before it', async () => {
    const night = given({ at: '2027-01-21T07:59' });
    expect(await night.rung()).toEqual([]);
    for (const asked of [night.notices.ending, night.notices.holders, night.kinds.all])
      expect(asked).not.toHaveBeenCalled();
    expect(await given({ at: '2027-01-21T08:00' }).rung()).toHaveLength(1);
  });
});
