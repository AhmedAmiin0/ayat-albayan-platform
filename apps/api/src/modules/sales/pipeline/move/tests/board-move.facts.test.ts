import type { LeadStatus } from '@ab/catalog';
import type { PipelineTrialState } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { boardMove } from '@/modules/sales/pipeline/move/board-move';
import { aMoveFacts } from '@/modules/sales/pipeline/move/move-facts.builder';

// docs/77-crm-pipeline-plan «Moving a card», rules 6 and 7: the trial states, the follow-up and
// the family's package change the answer for a target the table allows.

const AT = '2027-01-02T10:00:00.000Z';
const answer = (from: LeadStatus, to: LeadStatus, facts = aMoveFacts().build()) => {
  const a = boardMove(from, to, facts);
  return [a.kind, a.reason, a.at];
};

describe('boardMove by the trial state', () => {
  it.each<[PipelineTrialState, unknown[]]>([
    ['ahead', ['refused', 'trial_not_yet', AT]],
    ['attended', ['free', null, null]],
    ['awaiting', ['free', null, null]],
    ['missed', ['refused', 'trial_not_held', null]],
    ['none', ['confirm', 'no_trial_found', null]],
  ])('to «حضر» with a trial %s', (state, expected) => {
    const facts = aMoveFacts()
      .withTrial(state, state === 'ahead' ? AT : undefined)
      .build();
    expect(answer('trial_booked', 'trial_done', facts)).toEqual(expected);
  });

  it('a trial ahead refuses the follow-up stages and lost, naming its time', () => {
    const facts = aMoveFacts().withTrial('ahead', AT).build();
    for (const to of ['interested_no_slot', 'no_reply', 'lost'] as const)
      expect(answer('contacted', to, facts)).toEqual(['refused', 'trial_ahead', AT]);
  });

  it('a trial ahead makes the trial stage free; none opens the booking', () => {
    const ahead = aMoveFacts().withTrial('ahead', AT).build();
    expect(answer('contacted', 'trial_booked', ahead)).toEqual(['free', null, null]);
    expect(answer('no_reply', 'trial_booked', ahead)).toEqual(['free', null, null]);
    const missed = aMoveFacts().withTrial('missed').build();
    expect(answer('contacted', 'trial_booked', missed)).toEqual(['action', 'book_trial', null]);
  });

  it('a cancelled trial (missed) lets the lead go to lost after a confirmation', () => {
    const facts = aMoveFacts().withTrial('missed').build();
    expect(answer('trial_booked', 'lost', facts)).toEqual(['confirm', 'lost', null]);
  });
});

describe('boardMove by the follow-up', () => {
  it('asks for a confirmation when a follow-up would go out, naming when', () => {
    const facts = aMoveFacts().followUpAt(AT).build();
    expect(answer('contacted', 'no_reply', facts)).toEqual(['confirm', 'follow_up', AT]);
    expect(answer('new', 'interested_no_slot', facts)).toEqual(['confirm', 'follow_up', AT]);
  });

  it('is free when none would go out (paused, all sent, automatic messages off)', () => {
    expect(answer('contacted', 'no_reply')).toEqual(['free', null, null]);
  });
});

describe('boardMove by the family', () => {
  it('a family with a package refuses four stages, and lets contacted, done and lost through', () => {
    const facts = aMoveFacts().subscribed().build();
    for (const to of ['interested_no_slot', 'no_reply', 'trial_booked', 'converted'] as const)
      expect(answer('contacted', to, facts)).toEqual(['refused', 'already_subscribed', null]);
    expect(answer('no_reply', 'contacted', facts)).toEqual(['free', null, null]);
    expect(answer('contacted', 'lost', facts)).toEqual(['confirm', 'lost', null]);
  });

  it('a teacher number refuses the booking and the subscription', () => {
    const facts = aMoveFacts().ofFamily('teacher').build();
    expect(answer('contacted', 'trial_booked', facts)).toEqual(['refused', 'teacher_number', null]);
    expect(answer('contacted', 'converted', facts)).toEqual(['refused', 'teacher_number', null]);
  });

  it('a family without a package still opens the subscription as an action', () => {
    const facts = aMoveFacts().ofFamily('family').withTrial('attended').build();
    expect(answer('trial_done', 'converted', facts)).toEqual(['action', 'subscribe', null]);
  });

  it('a lost lead goes back to contacted before a subscription, whatever the facts', () => {
    const facts = aMoveFacts().ofFamily('family').build();
    expect(answer('lost', 'converted', facts)).toEqual(['refused', 'contact_first', null]);
    expect(answer('lost', 'contacted', facts)).toEqual(['free', null, null]);
  });
});
