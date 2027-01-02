import { describe, expect, it } from 'vitest';
import { nextStep } from '@/modules/finance/stripe/renewals/plan/next-step';
import type { StepInput } from '@/modules/finance/stripe/renewals/renewals.types';
import {
  ago,
  aLink,
  aRow,
  aStep,
  someFacts,
  withLeft,
} from '@/modules/finance/stripe/renewals/tests/renewal.builder';

/** The link's message was queued an hour ago and has not left: sending was stopped. */
const queued = (over: Partial<StepInput> = {}) =>
  nextStep(
    aStep({
      row: aRow({ state: 'link_sent', changed_at: ago(1) }),
      link: aLink(),
      sent: { link: 'pending', notice: null, reply: null },
      isLinkQueued: true,
      ...over,
    }),
  );
const wait = { do: 'wait' };

describe('nextStep while the link’s message has not left the queue', () => {
  it.each(['owes', 'sent_file', 'opted_out', 'says_paid', 'said_no', 'maybe_written'] as const)(
    '%s: what would have kept it back calls it back',
    (verdict) => {
      const closed = { do: 'close', why: verdict, tell: verdict };
      expect(queued({ verdict })).toEqual(closed);
      expect(queued({ verdict, mode: 'blocked' })).toEqual(closed);
    },
  );

  it('a lesson came back: the link ends too, so the row is not just dropped', () => {
    const over = { verdict: 'came_back', facts: someFacts({ finished: withLeft(1) }) } as const;
    expect(queued(over)).toEqual({ do: 'close', why: 'came_back', tell: 'came_back' });
  });

  it('the office wrote this child by hand meanwhile: closed without a word', () => {
    const closed = { do: 'close', why: 'already_written' };
    expect(queued({ verdict: 'already_written' })).toEqual(closed);
  });

  it.each(['send', 'not_ready', 'lesson_open'] as const)('%s: it may still leave', (verdict) => {
    expect(queued({ verdict })).toEqual(wait);
  });

  it('once it left, only the payment and the office end it', () => {
    expect(queued({ verdict: 'opted_out', isLinkQueued: false })).toEqual(wait);
  });
});
