import { describe, expect, it } from 'vitest';
import { kind } from '../../tests/kind.fixture';
import { remindersDue } from '../reminders-due';
import { ID, inputOf, on, paper } from './reminders.fixture';

const days = (input: Parameters<typeof remindersDue>[0], today: string) =>
  remindersDue(input, on(today)).map((due) => due.days);

describe('remindersDue: a paper that ends on 20 February', () => {
  const input = inputOf({ papers: [paper('p1', { valid_until: '2027-02-20' })] });

  it.each([
    ['the day before the first reminder', '2026-12-21', []],
    ['the first reminder day', '2026-12-22', [60]],
    ['a run missed on the first, the next day', '2026-12-23', [60]],
    ['the day before the second', '2027-01-20', [60]],
    ['the second reminder day', '2027-01-21', [30]],
    ['the day before the last', '2027-02-19', [30]],
    ['the last day', '2027-02-20', [0]],
    ['a run missed on the last, the next day', '2027-02-21', [0]],
    ['a week after it', '2027-02-27', [0]],
    ['eight days after it', '2027-02-28', []],
  ])('%s', (_label, today, expected) => {
    expect(days(input, today)).toEqual(expected);
  });

  it('keeps one key for a reminder day, however late the run', () => {
    const keys = ['2026-12-22', '2026-12-23', '2027-01-20', '2027-01-21'].map(
      (today) => remindersDue(input, on(today))[0]?.key,
    );
    expect(keys).toEqual([
      'staff_paper_ends:p1:2027-02-20:60',
      'staff_paper_ends:p1:2027-02-20:60',
      'staff_paper_ends:p1:2027-02-20:60',
      'staff_paper_ends:p1:2027-02-20:30',
    ]);
  });

  it('keeps the key of the last day in the week after it', () => {
    const keys = ['2027-02-20', '2027-02-21', '2027-02-27'].map(
      (today) => remindersDue(input, on(today))[0]?.key,
    );
    expect(new Set(keys)).toEqual(new Set(['staff_paper_ends:p1:2027-02-20:0']));
  });

  it('starts again when the last day moves', () => {
    const later = inputOf({ papers: [paper('p1', { valid_until: '2027-02-21' })] });
    expect(remindersDue(later, on('2026-12-23'))[0]?.key).toBe('staff_paper_ends:p1:2027-02-21:60');
  });

  it('reminds of the new last day on the day the old one would have been told', () => {
    const until = (valid_until: string) => inputOf({ papers: [paper('p1', { valid_until })] });
    const [last, early] = ['2027-03-31', '2027-04-30'].map(
      (day) => remindersDue(until(day), on('2027-03-31'))[0],
    );
    expect([last?.days, early?.days]).toEqual([0, 30]);
    expect(early?.key).not.toBe(last?.key);
  });

  it("counts the academy's day, not UTC's", () => {
    const night = { now: new Date('2027-02-19T21:30:00Z'), tz: 'Asia/Riyadh' };
    expect(remindersDue(input, night)).toEqual([
      {
        about: 'paper',
        id: 'p1',
        last_day: '2027-02-20',
        days: 0,
        key: 'staff_paper_ends:p1:2027-02-20:0',
      },
    ]);
  });

  it('a kind without reminders still tells the last day, once', () => {
    const quiet = { ...input, kinds: [kind(ID.identity, { remind_days: [] })] };
    expect([days(quiet, '2027-02-19'), days(quiet, '2027-02-20')]).toEqual([[], [0]]);
    const zero = { ...input, kinds: [kind(ID.identity, { remind_days: [7, 0] })] };
    expect(days(zero, '2027-02-20')).toEqual([0]);
  });
});

describe('remindersDue: what is renewed already', () => {
  const ending = paper('p1', { valid_until: '2027-01-11' });
  const TODAY = '2026-12-22';
  const contracts = [
    { id: 'c1', from_day: '2026-01-04', until_day: '2027-01-11' },
    { id: 'c2', from_day: '2027-01-12', until_day: null },
  ];
  const due = (given: Parameters<typeof inputOf>[0]) =>
    remindersDue(inputOf(given), on(TODAY)).map(({ id }) => id);

  it.each([
    ['one of its kind that ends later', { valid_until: '2028-01-11' }, []],
    // A national id for life says nothing of a passport that expires.
    ['one of its kind without a last day', { valid_until: null }, ['p1']],
    ['one of its kind that ends on the same day', { valid_until: '2027-01-11' }, ['p1', 'p2']],
    ['one that still waits for the office', { valid_until: null, accepted_at: null }, ['p1']],
    ['one of another kind', { kind_id: 'residence', valid_until: null }, ['p1']],
    ['one that ends sooner', { valid_until: '2026-12-01' }, ['p1']],
  ])('a paper beside %s', (_label, other, ids) => {
    expect(due({ papers: [ending, paper('p2', other)] })).toEqual(ids);
  });

  it('a contract that another follows, also one without a last day', () => {
    const kinds = [kind(ID.contract, { key: 'contract' })];
    expect(due({ kinds, contracts })).toEqual([]);
    expect(due({ kinds, contracts: contracts.slice(0, 1) })).toEqual(['c1']);
  });
});

describe('remindersDue: who and what stays silent', () => {
  const ending = paper('p1', { valid_until: '2027-01-11' });
  const TODAY = '2026-12-22';

  it.each([
    ['a paper without a last day', { papers: [paper('p1')] }],
    [
      'a paper the office has not accepted',
      { papers: [paper('p1', { valid_until: '2027-01-11', accepted_at: null })] },
    ],
    ['a kind switched off', { papers: [ending], kinds: [kind(ID.identity, { active: false })] }],
    ['a kind that is not there', { papers: [ending], kinds: [] }],
    ['somebody who has left', { papers: [ending], ended_on: '2026-12-21' }],
  ])('%s', (_label, given) => {
    expect(days(inputOf(given), TODAY)).toEqual([]);
  });

  it('still tells of somebody on the last day of work', () => {
    expect(days(inputOf({ papers: [ending], ended_on: TODAY }), TODAY)).toEqual([30]);
  });
});
