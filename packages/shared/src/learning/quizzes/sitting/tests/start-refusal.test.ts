import { describe, expect, it } from 'vitest';
import { startRefusal, termsOf, triesLeft, type StartFacts } from '..';

const NOW = '2026-12-24T10:00:00.000Z';
const BEFORE = '2026-12-24T09:00:00.000Z';
const AFTER = '2026-12-24T11:00:00.000Z';
const giving = { opens_at: BEFORE, closes_at: AFTER, tries: 2, minutes: null, stopped_at: null };
const line = { closes_at: null, tries: null, extra_pct: 0, taken_off_at: null } as const;
const may = (over: Partial<StartFacts> = {}) =>
  startRefusal({ giving, line, tries_used: 0, now: NOW, ...over });

describe('startRefusal', () => {
  it('lets her start inside the time with a try left', () => {
    expect(may()).toBeNull();
    expect(may({ tries_used: 1 })).toBeNull();
    expect(may({ giving: { ...giving, opens_at: NOW, closes_at: null } })).toBeNull();
  });

  it.each([
    ['taken_off', { line: { ...line, taken_off_at: BEFORE } }],
    ['stopped', { giving: { ...giving, stopped_at: BEFORE } }],
    ['not_open_yet', { giving: { ...giving, opens_at: AFTER } }],
    ['closed', { giving: { ...giving, closes_at: NOW } }],
    ['no_tries_left', { tries_used: 2 }],
  ] as const)('says %s', (code, over) => {
    expect(may(over)).toBe(code);
  });

  it('names the reason nothing can change first', () => {
    const over = { giving: { ...giving, stopped_at: BEFORE, closes_at: BEFORE }, tries_used: 5 };
    expect(may(over)).toBe('stopped');
    expect(may({ ...over, line: { ...line, taken_off_at: BEFORE } })).toBe('taken_off');
  });
});

describe('termsOf: her own closing day, tries and time beat the ones of the giving', () => {
  it('takes hers where she has one', () => {
    expect(termsOf(giving, { ...line, closes_at: NOW, tries: 5 })).toMatchObject({
      closes_at: NOW,
      tries: 5,
    });
    expect(termsOf(giving, line)).toMatchObject({ closes_at: AFTER, tries: 2 });
  });

  it('opens again for her alone', () => {
    const over = { giving: { ...giving, closes_at: BEFORE }, line: { ...line, closes_at: AFTER } };
    expect(may(over)).toBeNull();
    expect(may({ line: { ...line, tries: 3 }, tries_used: 2 })).toBeNull();
  });
});

describe('triesLeft', () => {
  it('never goes under 0 and ignores tries that were taken away', () => {
    expect(triesLeft(2, ['released', 'void'])).toBe(1);
    expect(triesLeft(2, ['released', 'open', 'waiting'])).toBe(0);
    expect(triesLeft(1, [])).toBe(1);
  });
});
