import { describe, expect, it } from 'vitest';
import { nextStep } from '@/modules/finance/stripe/renewals/plan/next-step';
import {
  ago,
  aRow,
  aStep,
  someFacts,
} from '@/modules/finance/stripe/renewals/tests/renewal.builder';

const found = (hours: number) => aRow({ found_at: ago(hours), changed_at: ago(hours) });
const at2029 = new Date('2027-01-10T17:29:00Z');
const at2030 = new Date('2027-01-10T17:30:00Z');

describe('nextStep of a package that waits for its first message', () => {
  it('ready: the link goes', () => {
    expect(nextStep(aStep())).toEqual({ do: 'send_link' });
  });

  it('a lesson came back: the row goes, so the real end counts as new', () => {
    expect(nextStep(aStep({ verdict: 'came_back' }))).toEqual({ do: 'forget' });
  });

  it.each(['renewed', 'left', 'already_written'] as const)('%s: closed silently', (verdict) => {
    expect(nextStep(aStep({ verdict }))).toEqual({ do: 'close', why: verdict });
  });

  it.each([
    'paused',
    'maybe_written',
    'unpaid_package',
    'owes',
    'sent_file',
    'opted_out',
    'says_paid',
    'said_no',
    'price',
  ] as const)('%s: the assistant is told at once, and the row closes', (verdict) => {
    const closed = { do: 'close', why: verdict, tell: verdict };
    expect(nextStep(aStep({ verdict, row: found(0) }))).toEqual(closed);
    expect(nextStep(aStep({ verdict, mode: 'blocked' }))).toEqual(closed);
  });

  it.each(['lesson_open', 'not_ready'] as const)('%s: waits until 48 h', (verdict) => {
    expect(nextStep(aStep({ verdict, row: found(47.9) }))).toEqual({ do: 'wait' });
  });

  it.each([
    ['the last lesson has no outcome', true, 'lesson_open'],
    ['any other cause', false, 'not_ready'],
  ] as const)('after 48 h, %s: told and closed', (_name, lessonOpen, why) => {
    const facts = someFacts({ lessonOpen });
    const told = { do: 'close', why, tell: why };
    expect(nextStep(aStep({ verdict: 'not_ready', facts, row: found(48) }))).toEqual(told);
    expect(nextStep(aStep({ facts, row: found(48) }))).toEqual(told);
  });

  it('what closes at once wins over the 48 h', () => {
    const row = found(72);
    expect(nextStep(aStep({ verdict: 'renewed', row }))).toMatchObject({ why: 'renewed' });
    expect(nextStep(aStep({ verdict: 'came_back', row }))).toEqual({ do: 'forget' });
  });

  it.each([
    ['1 h 59 after it was found', { row: found(1.99) }, 'wait'],
    ['2 h after it was found', { row: found(2) }, 'send_link'],
    ['at 20:29', { now: at2029 }, 'send_link'],
    ['at 20:30', { now: at2030 }, 'wait'],
  ] as const)('%s: %s', (_name, over, step) => {
    expect(nextStep(aStep(over))).toEqual({ do: step });
  });

  it('the hours are those of the guardian', () => {
    const facts = someFacts();
    const guardian = { ...facts.guardian, tz: 'America/New_York' };
    expect(nextStep(aStep({ facts: { ...facts, guardian } }))).toEqual({ do: 'wait' });
  });

  it('blocked: waits, and at 48 h it is told and closed', () => {
    expect(nextStep(aStep({ mode: 'blocked' }))).toEqual({ do: 'wait' });
    const late = aStep({ mode: 'blocked', row: found(48) });
    expect(nextStep(late)).toEqual({ do: 'close', why: 'not_ready', tell: 'not_ready' });
  });

  it.each(['send', 'came_back', 'paused', 'price'] as const)(
    'off, %s: closed as off',
    (verdict) => {
      const step = aStep({ verdict, mode: 'off', row: found(72) });
      expect(nextStep(step)).toEqual({ do: 'close', why: 'off' });
    },
  );

  it('a closed row, or a state this build does not know, is left alone', () => {
    expect(nextStep(aStep({ row: aRow({ state: 'closed', why: 'off' }) }))).toEqual({ do: 'wait' });
    expect(nextStep(aStep({ row: aRow({ state: 'later' }) }))).toEqual({ do: 'wait' });
  });
});
