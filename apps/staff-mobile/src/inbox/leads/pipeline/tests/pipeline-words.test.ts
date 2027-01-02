import { aPipelineCard } from '@ab/shared/testing';
import { t } from '@ab/mobile-kit';
import {
  cardName,
  lastLine,
  movedText,
  ownerValue,
  reasonText,
} from '@/inbox/leads/pipeline/pipeline-words';

const P = t.crm.pipeline;
const clock = { tz: 'Asia/Riyadh', cycle: '24' as const, now: new Date('2026-12-30T10:00:00Z') };
const AHEAD = '2026-12-31T13:00:00.000Z';

test('the name; else the number left to right; else «عميل بلا اسم»', () => {
  expect(cardName({ name: 'أم سارة', phone: null })).toBe('أم سارة');
  expect(cardName({ name: null, phone: '+966500000501' })).toMatch(/^\u2066.*\u2069$/);
  expect(cardName({ name: null, phone: null })).toBe(P.card.noName);
});

test('a reason names the trial day and time; a passed follow-up says «خلال دقائق»', () => {
  const ahead = { stage: 'lost' as const, kind: 'refused' as const, opens: null };
  expect(reasonText({ ...ahead, reason: 'trial_ahead', at: AHEAD }, clock)).toContain('16:00');
  const due = { ...ahead, kind: 'confirm' as const, reason: 'follow_up' as const };
  expect(reasonText({ ...due, at: '2026-12-30T09:00:00Z' }, clock)).toContain(P.move.soon);
  expect(reasonText({ ...due, at: null, reason: null }, clock)).toBe('');
});

test('the trial stage line follows the lesson: its time, then «هل حضر؟» after it ends', () => {
  const booked = aPipelineCard().inStage('trial_booked');
  const ahead = booked.withTrial({ state: 'ahead', starts_at: AHEAD, ends_at: null }).build();
  expect(lastLine(ahead, clock, true)).toContain('16:00');
  const running = { state: 'awaiting' as const, starts_at: '2026-12-30T09:50:00Z' };
  const inProgress = booked.withTrial({ ...running, ends_at: '2026-12-30T10:35:00Z' }).build();
  expect(lastLine(inProgress, clock, true)).toContain('12:50');
  const over = booked.withTrial({ ...running, ends_at: '2026-12-30T09:55:00Z' }).build();
  expect(lastLine(over, clock, true)).toBe(P.card.trialEnded);
  expect(lastLine(booked.build(), clock, true)).toBe(P.card.trialNone);
});

test('the follow-up stages say the next follow-up or that it is paused; else «بلا مسؤول»', () => {
  const card = aPipelineCard().inStage('no_reply');
  expect(lastLine(card.following(null, true).build(), clock, true)).toBe(t.followUps.paused);
  expect(lastLine(card.following(AHEAD).build(), clock, true)).toContain('16:00');
  expect(lastLine(aPipelineCard().build(), clock, true)).toBe(P.owner.none);
  expect(lastLine(aPipelineCard().build(), clock, false)).toBeNull();
});

test('the owner value and the move message', () => {
  const people = [{ id: 'a1000000-0000-4000-8000-000000000001', name: 'سلمى' }];
  expect(ownerValue('mine', people)).toBe(P.owner.mine);
  expect(ownerValue(people[0]?.id ?? '', people)).toBe('سلمى');
  expect(movedText(aPipelineCard().named('أم سارة').build(), 'lost')).toContain('أم سارة');
});
