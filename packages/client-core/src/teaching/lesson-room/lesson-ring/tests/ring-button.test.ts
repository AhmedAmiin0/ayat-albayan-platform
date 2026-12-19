import type { RingCallee, RingRefusal, RingStatus } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { ringButtonView } from '../ring-button';

const ID = '00000000-0000-4000-8000-000000000001';
const last = (status: RingStatus) => ({ id: ID, status, expires_at: '2026-12-20T10:10:30Z' });
const callee = (over: Partial<RingCallee> = {}) => ({
  refusal: null,
  last: null,
  left: 2,
  ...over,
});

describe('ringButtonView (docs/76 §9.3)', () => {
  it('rings with the rings left when nothing refuses', () => {
    expect(ringButtonView(callee())).toEqual({ kind: 'ring', chip: null, left: 2 });
  });

  it.each<[RingRefusal, string]>([
    ['ring_off', 'hidden'],
    ['outside_window', 'hidden'],
    ['not_platform', 'hidden'],
    ['group_lesson', 'hidden'],
    ['no_callee', 'hidden'],
    ['callee_in_room', 'in_room'],
    ['already_ringing', 'ringing'],
    ['ring_limit', 'spent'],
  ])('%s shows %s', (refusal, kind) => {
    expect(ringButtonView(callee({ refusal })).kind).toBe(kind);
  });

  it.each<[RingStatus, string | null]>([
    ['ringing', null],
    ['joined', 'joined'],
    ['declined', 'declined'],
    ['missed', 'missed'],
  ])('a last ring %s shows chip %s', (status, chip) => {
    expect(ringButtonView(callee({ last: last(status), left: 1 })).chip).toBe(chip);
  });

  it('a declined first ring still rings once more', () => {
    const view = ringButtonView(callee({ last: last('declined'), left: 1 }));
    expect(view).toEqual({ kind: 'ring', chip: 'declined', left: 1 });
  });
});
