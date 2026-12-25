import { describe, expect, it } from 'vitest';
import { broadcastVerdict } from '@/modules/messaging/messaging-jobs/broadcasts/send-check/before-send';
import type { SendCheck } from '@/modules/messaging/messaging-jobs/broadcasts/send-check/send-check.schemas';

const NOON = new Date('2027-01-02T09:00:00Z');
const NIGHT = new Date('2027-01-02T21:00:00Z');
const RIYADH = 'Asia/Riyadh';
const TEN_MIN = new Date(NOON.getTime() + 10 * 60_000);

const check = (over: Partial<SendCheck> = {}): SendCheck => ({
  found: true,
  state: 'running',
  test: false,
  person_state: 'queued',
  person_reason: null,
  live: true,
  family_without_tick: false,
  wrote_after_start: false,
  addresses: ['+966500073001'],
  zone: RIYADH,
  ...over,
});

const verdict = (c: SendCheck, opts: { on?: boolean; allowed?: boolean; now?: Date } = {}) =>
  broadcastVerdict({
    check: c,
    sectionOn: opts.on ?? true,
    allowed: opts.allowed ?? true,
    now: opts.now ?? NOON,
  });

describe('the campaign owner right before a row goes (rules 8, 10, 11, 16)', () => {
  it('a running campaign, a person in the day: send', () => {
    expect(verdict(check())).toEqual({ kind: 'send' });
  });

  it('the switch off: wait ten minutes, whatever the campaign says', () => {
    expect(verdict(check(), { on: false })).toEqual({ kind: 'wait', until: TEN_MIN });
  });

  it.each(['paused', 'held', 'draft', 'scheduled'] as const)('%s: wait ten minutes', (state) => {
    expect(verdict(check({ state }))).toEqual({ kind: 'wait', until: TEN_MIN });
  });

  it.each(['cancelled', 'done'] as const)('%s: dropped as cancelled', (state) => {
    expect(verdict(check({ state }))).toEqual({ kind: 'drop', reason: 'cancelled' });
  });

  it('no campaign behind the row: dropped, never sent', () => {
    expect(verdict(check({ found: false }))).toEqual({ kind: 'drop', reason: 'cancelled' });
  });

  it.each([
    [{ person_state: null }, 'left_audience'],
    [{ person_state: 'stopped', person_reason: 'merged' }, 'merged'],
    [{ live: false }, 'contact_gone'],
    [{ family_without_tick: true }, 'became_family'],
    [{ wrote_after_start: true }, 'wrote_after_start'],
  ] as const)('%o: dropped as %s', (over, reason) => {
    expect(verdict(check(over))).toEqual({ kind: 'drop', reason });
  });

  it('a person who asked to stop: dropped at once', () => {
    expect(verdict(check(), { allowed: false })).toEqual({ kind: 'drop', reason: 'stopped' });
  });

  it("in the person's rest hours: wait until 08:00 their time", () => {
    const until = new Date('2027-01-03T05:00:00Z');
    expect(verdict(check(), { now: NIGHT })).toEqual({ kind: 'wait', until });
  });

  it('a test copy goes unless it is rest hours, never asked about people', () => {
    const test = check({ test: true, person_state: null, live: false });
    expect(verdict(test)).toEqual({ kind: 'send' });
    expect(verdict(test, { now: NIGHT }).kind).toBe('wait');
  });

  it.each(['draft', 'scheduled', 'paused'] as const)(
    'a test copy of a %s campaign goes too: it is sent from the review step',
    (state) => {
      expect(verdict(check({ state, test: true }))).toEqual({ kind: 'send' });
    },
  );

  it('a test copy waits while the switch is off', () => {
    expect(verdict(check({ state: 'draft', test: true }), { on: false }).kind).toBe('wait');
  });

  it('a paused campaign beats a stop: the row waits, the stop drops it once resumed', () => {
    expect(verdict(check({ state: 'paused' }), { allowed: false }).kind).toBe('wait');
  });
});
