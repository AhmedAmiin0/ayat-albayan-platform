import { describe, expect, it } from 'vitest';
import { nextStep } from '@/modules/finance/stripe/renewals/plan/next-step';
import type {
  Answer,
  RenewalRow,
  StepInput,
} from '@/modules/finance/stripe/renewals/renewals.types';
import {
  ago,
  aLink,
  aRow,
  aStep,
  aText,
  someFacts,
  withLeft,
} from '@/modules/finance/stripe/renewals/tests/renewal.builder';

/** The link was held back; after it the fallback arrived, or is not sent yet. */
const SENT: Record<string, StepInput['sent']> = {
  link_sent: { link: 'held_back', notice: null, reply: null },
  notice_sent: { link: 'held_back', notice: 'arrived', reply: null },
};
type Over = Partial<StepInput> & { hours?: number; told_why?: RenewalRow['told_why'] };

function step(state: string, { hours = 1, told_why = null, ...over }: Over = {}) {
  const row = aRow({ state, told_why, changed_at: ago(hours) });
  const link = aLink({ expires_at: ago(hours - 168) });
  return nextStep(aStep({ row, link, sent: SENT[state], ...over }));
}
const wait = { do: 'wait' };
const closed = (why: string, tell = why) => ({ do: 'close', why, tell });
const night = new Date('2027-01-10T20:00:00Z');

describe.each(['link_sent', 'notice_sent'])('nextStep while it listens, in %s', (state) => {
  it('a lesson came back: closed, and the assistant is told', () => {
    const facts = someFacts({ finished: withLeft(1), staffWrote: true });
    expect(step(state, { facts, answer: aText() })).toEqual(closed('came_back'));
  });

  it('the office wrote: in_talk when nothing was told yet, else silent', () => {
    const facts = someFacts({ staffWrote: true });
    expect(step(state, { facts, answer: aText() })).toEqual(closed('handled', 'in_talk'));
    const told = step(state, { facts, told_why: 'sent_voice' });
    expect(told).toEqual({ do: 'close', why: 'handled' });
  });

  it.each([
    ['stop', 'opted_out'],
    ['file', 'sent_file'],
    ['paid', 'says_paid'],
    ['no', 'said_no'],
  ] as const)('the family answers %s: closed, and the assistant is told', (kind, why) => {
    expect(step(state, { answer: { kind } })).toEqual(closed(why));
  });

  it('the family asked to stop in any other way: closed too', () => {
    expect(step(state, { facts: someFacts({ optedOut: true }) })).toEqual(closed('opted_out'));
  });

  it('any other text: the link goes there', () => {
    const to = aText();
    expect(step(state, { answer: to })).toEqual({ do: 'send_reply', to });
  });

  it.each([9, 10])('a text on day %i: the link goes, although its 7 days are over', (day) => {
    const to = aText();
    const late = step(state, { answer: to, hours: day * 24, told_why: 'no_answer' });
    expect(late).toEqual({ do: 'send_reply', to });
  });

  it('a text at night that is older than 1 h waits for the morning', () => {
    const old = aText({ at: new Date(night.getTime() - 3_600_001).toISOString() });
    expect(step(state, { answer: old, now: night })).toEqual(wait);
    const fresh = aText({ at: new Date(night.getTime() - 3_600_000).toISOString() });
    expect(step(state, { answer: fresh, now: night })).toEqual({ do: 'send_reply', to: fresh });
  });

  it('a voice note: told once, and it does not fall through to another reason', () => {
    const answer: Answer = { kind: 'voice' };
    expect(step(state, { answer })).toEqual({ do: 'tell', why: 'sent_voice' });
    expect(step(state, { answer, told_why: 'no_answer' })).toMatchObject({ why: 'sent_voice' });
    const again = { answer, told_why: 'sent_voice', hours: 60, mode: 'blocked' } as const;
    expect(step(state, again)).toEqual(wait);
  });

  it('14 days of silence: closed silently', () => {
    const silent = { do: 'close', why: 'silent' };
    expect(step(state, { hours: 335.9, told_why: 'no_answer', mode: 'blocked' })).toEqual(wait);
    expect(step(state, { hours: 336, told_why: 'no_answer' })).toEqual(silent);
  });
});

describe('the fallback of a link that was held back', () => {
  it('goes by day, and at 20:45 it waits until 09:00', () => {
    expect(step('link_sent')).toEqual({ do: 'send_notice' });
    expect(step('link_sent', { now: new Date('2027-01-10T17:45:00Z') })).toEqual(wait);
    expect(step('link_sent', { now: new Date('2027-01-11T05:59:00Z') })).toEqual(wait);
    expect(step('link_sent', { now: new Date('2027-01-11T06:00:00Z') })).toEqual({
      do: 'send_notice',
    });
  });

  it('is not sent twice, nor after another refusal than 131049', () => {
    expect(step('notice_sent')).toEqual(wait);
    const sent = { link: 'failed', notice: null, reply: null } as const;
    expect(step('link_sent', { sent })).toEqual({ do: 'tell', why: 'not_delivered' });
  });

  it('could not go for 48 h: the assistant is told that nothing arrived', () => {
    expect(step('link_sent', { mode: 'blocked', hours: 47.9 })).toEqual(wait);
    const late = { mode: 'blocked', hours: 48 } as const;
    expect(step('link_sent', late)).toEqual({ do: 'tell', why: 'not_delivered' });
  });
});

describe('after the fallback', () => {
  const sent = (notice: StepInput['sent']['notice']): StepInput['sent'] => ({
    link: 'held_back',
    notice,
    reply: null,
  });

  it('the office sent the link by hand: back to waiting for the payment', () => {
    const byHand = { link: 'arrived', notice: 'arrived', reply: null } as const;
    const facts = someFacts({ staffWrote: true });
    expect(step('notice_sent', { sent: byHand, facts })).toEqual({ do: 'back_to_link' });
  });

  it.each(['failed', 'held_back', null] as const)(
    'it %s: told not_delivered, and it listens on',
    (notice) => {
      const told = { do: 'tell', why: 'not_delivered' };
      expect(step('notice_sent', { sent: sent(notice) })).toEqual(told);
      expect(step('notice_sent', { sent: sent(notice), told_why: 'not_delivered' })).toEqual(wait);
    },
  );

  it.each(['arrived', 'pending'] as const)(
    'it %s, and 48 h of silence: told no_answer once',
    (notice) => {
      const over = { sent: sent(notice), hours: 48 };
      expect(step('notice_sent', { ...over, hours: 47.9 })).toEqual(wait);
      expect(step('notice_sent', over)).toEqual({ do: 'tell', why: 'no_answer' });
      expect(step('notice_sent', { ...over, told_why: 'no_answer' })).toEqual(wait);
      expect(step('notice_sent', { ...over, told_why: 'sent_voice' })).toEqual(wait);
    },
  );
});
