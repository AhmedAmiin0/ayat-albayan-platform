import type { PipelineCard, PipelineTrial } from '@ab/shared';
import { aPipelineCard } from '@ab/shared/testing';
import { locale, t } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import { dayAndTime, fill } from '@/features/sales/pipeline/api';
import { leadCardView } from '@/features/sales/pipeline/LeadCard/lead-card.helpers';

const P = t.crm.pipeline;
const clock = { cycle: '24', locale } as const;
const now = new Date('2026-12-30T10:00:00.000Z');
const SOON = '2026-12-31T10:00:00.000Z';
const SALMA = { id: 's', name: 'سلمى' };
const view = (card: PipelineCard, ownersShown = true) =>
  leadCardView({ card, now, clock, ownersShown, base: 'admin' });
const last = (card: PipelineCard, ownersShown = true) => view(card, ownersShown).last;

describe('the last line of a lead card', () => {
  const trial = (patch: Partial<PipelineTrial>) =>
    aPipelineCard()
      .inStage('trial_booked')
      .withTrial({ state: 'ahead', starts_at: SOON, ends_at: null, ...patch })
      .build();

  it('a trial ahead says when; one that ended asks whether it was held', () => {
    expect(last(trial({}))).toBe(fill(P.card.trialAt, dayAndTime(SOON, clock)));
    const ended = { starts_at: '2026-12-30T08:00:00Z', ends_at: '2026-12-30T08:45:00Z' };
    expect(last(trial({ state: 'awaiting', ...ended }))).toBe(P.card.trialEnded);
    expect(last(trial({ starts_at: null }))).toBe(P.card.trialEnded);
  });

  it.each([
    ['attended', P.card.trialAttended],
    ['missed', P.card.trialMissed],
    ['none', P.card.trialNone],
  ] as const)('a trial that is %s says so', (state, words) => {
    expect(last(trial({ state }))).toBe(words);
  });

  it('trial booked without a trial says there is none', () => {
    expect(last(aPipelineCard().inStage('trial_booked').build())).toBe(P.card.trialNone);
  });

  it('the next follow-up, or that it is paused, before the missing owner', () => {
    const { day, time } = dayAndTime(SOON, clock);
    const due = fill(t.followUps.next, { time: `${day} ${time}` });
    expect(last(aPipelineCard().following(SOON).build())).toBe(due);
    expect(last(aPipelineCard().following(SOON, true).build())).toBe(t.followUps.paused);
    expect(last(aPipelineCard().following(null).build())).toBe(P.owner.none);
  });

  it('no owner is said only while owners are shown', () => {
    expect(last(aPipelineCard().build())).toBe(P.owner.none);
    expect(last(aPipelineCard().build(), false)).toBeNull();
    expect(last(aPipelineCard().ownedBy(SALMA).build())).toBeNull();
  });
});

describe('the rest of a lead card', () => {
  it('its owner by name, hidden while owners are not shown', () => {
    const owned = aPipelineCard().ownedBy(SALMA).build();
    const label = fill(P.owner.spoken, { name: 'سلمى' });
    expect(view(owned).owner).toEqual({ ...SALMA, label });
    expect(view(owned, false).owner).toBeNull();
  });

  it('the goal before the last message; no number, no chat', () => {
    const card = aPipelineCard().build();
    expect(view(card).second).toBe(card.last_preview);
    expect(view(aPipelineCard().withGoal('حفظ').build()).second).toBe('حفظ');
    expect(view(card).chat).not.toBeNull();
    expect(view(aPipelineCard().withPhone(null).build()).chat).toBeNull();
  });
});
