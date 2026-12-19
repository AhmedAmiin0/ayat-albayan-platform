import type { LessonCallState } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { ringButtonView } from '../lesson-call.view';

const base: LessonCallState = {
  server_now: '2026-12-18T10:05:00.000Z',
  can_ring: true,
  refusal: null,
  rings_left: 2,
  daily_max: 2,
  ring_seconds: 30,
  last: null,
};
const last = (state: NonNullable<LessonCallState['last']>['state']) => ({
  id: '7d3b1c2e-1f4a-4c2b-9a51-3b1e2f4c5d6e',
  state,
  created_at: '2026-12-18T10:04:00.000Z',
  ended_at: null,
});

describe('ringButtonView', () => {
  it('names the side it rings', () => {
    expect(ringButtonView(base, 'to_student')).toMatchObject({ show: true, label: 'toStudent' });
    expect(ringButtonView(base, 'to_teacher')).toMatchObject({ label: 'toTeacher', enabled: true });
  });

  it('hides the button while the answer is loading', () => {
    expect(ringButtonView(undefined, 'to_student').show).toBe(false);
  });

  it.each(['call_disabled', 'call_window_closed', 'already_in_room'] as const)(
    'hides the button when the gate answers %s',
    (refusal) => {
      expect(ringButtonView({ ...base, can_ring: false, refusal }, 'to_student').show).toBe(false);
    },
  );

  it('shows the spent day as a disabled limit button, with the setting\'s limit under it', () => {
    const spent = { ...base, can_ring: false, refusal: 'daily_limit' as const, rings_left: 0 };
    expect(ringButtonView({ ...spent, daily_max: 3 }, 'to_student')).toEqual({
      show: true,
      label: 'limit',
      enabled: false,
      status: null,
      hint: { key: 'tomorrow', n: 3 },
    });
  });

  it('tells the rings left today under a ready button, and nothing while it rings', () => {
    const ready = ringButtonView({ ...base, rings_left: 1 }, 'to_teacher');
    expect(ready.hint).toEqual({ key: 'left', n: 1 });
    const live = { ...base, can_ring: false, last: last('ringing') };
    expect(ringButtonView(live, 'to_student').hint).toBeNull();
    expect(ringButtonView(undefined, 'to_student').hint).toBeNull();
  });

  it('shows ringing while a ring is live, and nothing can be pressed', () => {
    const live = { ...base, rings_left: 1, last: last('ringing') };
    expect(ringButtonView(live, 'to_teacher')).toMatchObject({ label: 'ringing', enabled: false });
  });

  it.each(['declined', 'missed', 'answered'] as const)('keeps the last outcome %s', (state) => {
    const after = { ...base, rings_left: 1, last: last(state) };
    expect(ringButtonView(after, 'to_student')).toMatchObject({ status: state, enabled: true });
  });

  it('shows no outcome for a cancelled ring', () => {
    expect(ringButtonView({ ...base, last: last('cancelled') }, 'to_student').status).toBeNull();
  });
});
