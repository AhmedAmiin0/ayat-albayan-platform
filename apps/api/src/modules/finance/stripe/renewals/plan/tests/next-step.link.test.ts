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
  withLeft,
} from '@/modules/finance/stripe/renewals/tests/renewal.builder';

const STATES = ['link_sent', 'notice_sent', 'reply_sent'] as const;
const held = { link: 'held_back', notice: 'arrived', reply: 'arrived' } as const;
const own = (paid: number) => aPackage({ id: 'own', paid });
const next = aPackage({ id: 'next', paid: 0 });
const churned = { ...someFacts().student, status: 'churned' } as const;

const step = (state: string, facts: Partial<RenewalFacts>, over: Partial<StepInput> = {}) =>
  nextStep(
    aStep({
      row: aRow({ state, changed_at: ago(1) }),
      facts: someFacts(facts),
      link: aLink(),
      sent: held,
      answer: { kind: 'stop' },
      ...over,
    }),
  );

describe.each(STATES)('nextStep of a row with a link, in %s', (state) => {
  it('the link is paid: closed', () => {
    const link = aLink({ status: 'paid' });
    expect(step(state, { own: own(0) }, { link })).toEqual({ do: 'close', why: 'paid' });
  });

  it('its own package is paid in full another way: closed, also while the card is read', () => {
    const paid = { do: 'close', why: 'paid' };
    expect(step(state, { own: own(120) })).toEqual(paid);
    expect(step(state, { own: own(120) }, { link: aLink({ processing: true }) })).toEqual(paid);
  });

  it('a link that is being paid is left alone', () => {
    const facts = { own: own(50), after: [next], paused: true, student: churned };
    const link = aLink({ processing: true, expires_at: ago(99) });
    expect(step(state, facts, { link })).toEqual({ do: 'wait' });
  });

  it('its own package is paid in part: closed, and the assistant is told', () => {
    const told = { do: 'close', why: 'part_paid', tell: 'part_paid' };
    expect(step(state, { own: own(50), after: [next] })).toEqual(told);
  });

  it.each([
    ['cancelled by a person', aLink({ status: 'cancelled' })],
    ['gone', null],
  ])('a link %s: closed, and no message', (_name, link) => {
    const closed = { do: 'close', why: 'link_cancelled' };
    expect(step(state, { own: own(0), after: [next], paused: true }, { link })).toEqual(closed);
  });

  it('a later package that is not its own, paid or not: closed silently', () => {
    const renewed = { do: 'close', why: 'renewed' };
    expect(step(state, { own: own(0), after: [next], paused: true })).toEqual(renewed);
  });

  it('paused: closed, and the assistant is told', () => {
    const told = { do: 'close', why: 'paused', tell: 'paused' };
    expect(step(state, { paused: true, student: churned })).toEqual(told);
  });

  it('the student left: closed silently', () => {
    expect(step(state, { student: churned })).toEqual({ do: 'close', why: 'left' });
  });

  it('the verdict does not decide here: our own fallback reads as already written', () => {
    const over = { verdict: 'already_written', answer: null } as const;
    expect(step(state, {}, over)).not.toMatchObject({ why: 'already_written' });
  });
});

describe.each(['link_sent', 'reply_sent'] as const)(
  'nextStep after the address, in %s',
  (state) => {
    const row = (hours: number, told_why: string | null = null) =>
      aRow({ state, changed_at: ago(hours), told_why });
    const all = (arrival: 'arrived' | 'pending' | 'failed' | null) =>
      ({ link: arrival, notice: null, reply: arrival }) as const;
    const told = { do: 'tell', why: 'not_delivered' };
    const base = { answer: null } as const;

    it('it arrived: waits for the payment, whatever the family or the office writes', () => {
      const over = { row: row(60), sent: all('arrived'), answer: { kind: 'no' } } as const;
      expect(step(state, { staffWrote: true, finished: withLeft(1) }, over)).toEqual({
        do: 'wait',
      });
    });

    it('no delivery: waits 48 h, then the assistant is told once', () => {
      const sent = all('pending');
      expect(step(state, {}, { ...base, row: row(47.9), sent })).toEqual({ do: 'wait' });
      expect(step(state, {}, { ...base, row: row(48), sent })).toEqual(told);
      const again = { ...base, row: row(49, 'not_delivered'), sent };
      expect(step(state, {}, again)).toEqual({ do: 'wait' });
    });

    it.each(['failed', null] as const)(
      '%s: told at once, and the link stays payable',
      (arrival) => {
        const sent = all(arrival);
        expect(step(state, {}, { ...base, row: row(0), sent })).toEqual(told);
        expect(step(state, {}, { ...base, row: row(0, 'no_answer'), sent })).toEqual(told);
        const again = { ...base, row: row(0, 'not_delivered'), sent };
        expect(step(state, {}, again)).toEqual({ do: 'wait' });
      },
    );

    it('unpaid one hour after the link ended: closed, and the assistant is told', () => {
      const over = (hours: number) => ({
        ...base,
        row: row(169),
        sent: all('arrived'),
        link: aLink({ expires_at: ago(hours) }),
      });
      expect(step(state, {}, over(0.9))).toEqual({ do: 'wait' });
      expect(step(state, {}, over(1))).toEqual({ do: 'close', why: 'unpaid', tell: 'unpaid' });
    });
  },
);

it('a reply that is held back is not held back again: the assistant is told', () => {
  const row = aRow({ state: 'reply_sent', changed_at: ago(0) });
  const sent = { link: 'held_back', notice: 'arrived', reply: 'held_back' } as const;
  expect(step('reply_sent', {}, { row, sent })).toEqual({ do: 'tell', why: 'not_delivered' });
});
