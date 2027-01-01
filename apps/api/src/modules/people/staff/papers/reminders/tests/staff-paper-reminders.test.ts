import { describe, expect, it } from 'vitest';
import { ID, identity, ruleOf } from '@/modules/people/staff/papers/tests/staff-papers.rows';
import {
  both,
  contract,
  given,
  LAST,
  OFFICE,
  one,
  paper,
} from '@/modules/people/staff/papers/reminders/tests/paper-reminders.fakes';

describe('StaffPaperReminders: when a paper or contract ends', () => {
  it.each([
    ['on the first reminder day', '2027-01-21T09:00', 30],
    ['the day after a missed run, under the same key', '2027-01-22T09:00', 30],
    ['on the next reminder day', '2027-02-13T09:00', 7],
    ['on the last day', `${LAST}T09:00`, 0],
    ['within the week after it', '2027-02-26T09:00', 0],
  ])('rings the holders and the person %s', async (_label, at, days) => {
    expect(await given({ at }).rung()).toEqual(both(days));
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
    expect(await given({ at, people }).rung()).toEqual([[`${OFFICE}:60`, [ID.admin]]]);
  });
});
