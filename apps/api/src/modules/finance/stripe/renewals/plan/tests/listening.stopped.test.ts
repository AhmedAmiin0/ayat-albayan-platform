import { describe, expect, it } from 'vitest';
import { nextStep } from '@/modules/finance/stripe/renewals/plan/next-step';
import type { StepInput } from '@/modules/finance/stripe/renewals/renewals.types';
import {
  ago,
  aLink,
  aRow,
  aStep,
  aText,
} from '@/modules/finance/stripe/renewals/tests/renewal.builder';

const step = (over: Partial<StepInput>, told_why: string | null = null) =>
  nextStep(
    aStep({
      row: aRow({ state: 'notice_sent', changed_at: ago(5), told_why }),
      link: aLink(),
      sent: { link: 'held_back', notice: 'arrived', reply: null },
      ...over,
    }),
  );
const wait = { do: 'wait' };

describe.each(['blocked', 'off'] as const)(
  'the family writes while nothing may leave (%s)',
  (mode) => {
    it('a short stop says nothing: the link goes as soon as it may', () => {
      expect(step({ mode, answer: aText({ at: ago(0.9) }) })).toEqual(wait);
    });

    it('after an hour the assistant is told once that she must send it', () => {
      const answer = aText({ at: ago(1) });
      expect(step({ mode, answer })).toEqual({ do: 'tell', why: 'not_ready' });
      expect(step({ mode, answer }, 'not_ready')).toEqual(wait);
    });
  },
);

describe('the family writes at night', () => {
  it('nobody is told: the link goes in the morning', () => {
    const now = new Date('2027-01-10T20:00:00Z');
    const answer = aText({ at: new Date(now.getTime() - 2 * 3_600_000).toISOString() });
    expect(step({ now, answer })).toEqual(wait);
  });
});
