import { describe, expect, it } from 'vitest';
import { kind } from '../../tests/kind.fixture';
import { remindersDue } from '../reminders-due';
import { ID, inputOf, on, paper } from './reminders.fixture';

const RUNNING = { id: 'c2', from_day: '2026-01-04', until_day: '2027-01-03' };
const PAST = { id: 'c1', from_day: '2025-01-04', until_day: '2026-01-03' };
const NEXT = { id: 'c3', from_day: '2027-01-04', until_day: '2027-01-20' };
const OPEN = { id: 'c4', from_day: '2026-01-04', until_day: null };
const contractKind = kind(ID.contract, { key: 'contract', remind_days: [60, 30] });
const keysOn = (input: Parameters<typeof remindersDue>[0], today = '2026-12-22') =>
  remindersDue(input, on(today)).map((due) => due.key);

describe('remindersDue: the contract that runs', () => {
  it('tells of it on the days of the contract kind, not of a past or open one', () => {
    const input = inputOf({ kinds: [contractKind], contracts: [PAST, RUNNING, OPEN] });
    expect(remindersDue(input, on('2026-12-22'))).toEqual([
      {
        about: 'contract',
        id: 'c2',
        last_day: '2027-01-03',
        days: 30,
        key: 'staff_contract_ends:c2:2027-01-03:30',
      },
    ]);
  });

  it('is silent about one that the next one follows', () => {
    const input = inputOf({ kinds: [contractKind], contracts: [RUNNING, NEXT] });
    expect(keysOn(input)).toEqual([]);
  });

  it.each([
    ['the day after it ends', '2027-01-04', []],
    ['a day later: a gap', '2027-01-05', ['staff_contract_ends:c2:2027-01-03:30']],
  ])('with a next one that begins %s', (_label, from_day, keys) => {
    const contracts = [RUNNING, { ...NEXT, from_day, until_day: null }];
    expect(keysOn(inputOf({ kinds: [contractKind], contracts }))).toEqual(keys);
  });

  it('tells of a short one from its first day on', () => {
    const input = inputOf({ kinds: [contractKind], contracts: [NEXT] });
    expect([keysOn(input, '2027-01-03'), keysOn(input, '2027-01-04')]).toEqual([
      [],
      ['staff_contract_ends:c3:2027-01-20:30'],
    ]);
  });

  it('tells once of a contract that also has its paper', () => {
    const own = { kind_id: ID.contract, contract_id: 'c2', valid_until: '2027-01-03' };
    const papers = [paper('p1', own)];
    const input = inputOf({ kinds: [contractKind], contracts: [RUNNING], papers });
    expect(keysOn(input)).toEqual(['staff_contract_ends:c2:2027-01-03:30']);
  });

  it("follows its own kind's reminder days, whatever kinds stand before it", () => {
    const kinds = [kind(ID.identity, { remind_days: [90] }), contractKind];
    const papers = [paper('p1', { kind_id: ID.contract, valid_until: '2027-02-20' })];
    const input = inputOf({ kinds, papers, contracts: [RUNNING] });
    expect(remindersDue(input, on('2026-12-22')).map((due) => [due.id, due.days])).toEqual([
      ['p1', 60],
      ['c2', 30],
    ]);
  });

  it('is silent with the contract kind switched off, or for somebody who has left', () => {
    const off = { ...contractKind, active: false };
    expect(keysOn(inputOf({ kinds: [off], contracts: [RUNNING] }))).toEqual([]);
    expect(keysOn(inputOf({ kinds: [], contracts: [RUNNING] }))).toEqual([]);
    const left = { kinds: [contractKind], contracts: [RUNNING], ended_on: '2026-12-21' };
    expect(keysOn(inputOf(left))).toEqual([]);
  });
});
