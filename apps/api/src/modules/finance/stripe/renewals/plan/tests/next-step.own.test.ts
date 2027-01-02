import { describe, expect, it } from 'vitest';
import { nextStep } from '@/modules/finance/stripe/renewals/plan/next-step';
import type { RenewalFacts, StepInput } from '@/modules/finance/stripe/renewals/renewals.types';
import {
  ago,
  aLink,
  aPackage,
  aRow,
  aStep,
  someFacts,
} from '@/modules/finance/stripe/renewals/tests/renewal.builder';

const own = (paid: number) => aPackage({ id: 'own', paid });
const next = aPackage({ id: 'next', paid: 0 });
const arrived = { link: 'arrived', notice: 'arrived', reply: 'arrived' } as const;

const step = (state: string, facts: Partial<RenewalFacts>, over: Partial<StepInput> = {}) =>
  nextStep(
    aStep({
      row: aRow({ state, changed_at: ago(1) }),
      facts: someFacts(facts),
      link: aLink(),
      sent: arrived,
      ...over,
    }),
  );

describe.each(['link_sent', 'notice_sent', 'reply_sent'])(
  'the link’s own package, in %s',
  (state) => {
    it('the office cancelled its own package: the link ends, so its page cannot be paid', () => {
      const cancelled = { ...own(0), status: 'cancelled' } as const;
      const closed = { do: 'close', why: 'link_cancelled' };
      expect(step(state, { own: cancelled, paused: true })).toEqual(closed);
      const link = aLink({ processing: true });
      expect(step(state, { own: cancelled }, { link })).toEqual({ do: 'wait' });
    });

    it('paid, and another later package holds money too: closed, and a person looks', () => {
      const twice = { do: 'close', why: 'paid', tell: 'paid_twice' };
      const second = aPackage({ id: 'second', paid: 60 });
      const facts = { own: own(120), after: [second] };
      expect(step(state, facts)).toEqual(twice);
      expect(step(state, { after: [second] }, { link: aLink({ status: 'paid' }) })).toEqual(twice);
      expect(step(state, { ...facts, after: [next] })).toEqual({ do: 'close', why: 'paid' });
    });
  },
);
