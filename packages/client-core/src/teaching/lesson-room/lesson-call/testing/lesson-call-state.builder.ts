import type { LessonCallRefusal, LessonCallState, LessonRingState } from '@ab/schedule';

const RING_ID = '7d3b1c2e-1f4a-4c2b-9a51-3b1e2f4c5d6e';

const OPEN: LessonCallState = {
  server_now: '2026-12-18T10:05:00.000Z',
  can_ring: true,
  refusal: null,
  rings_left: 2,
  daily_max: 2,
  ring_seconds: 30,
  last: null,
};

/** A ring button's server state: `aLessonCallState().rang('declined').build()`. */
export function aLessonCallState(base: LessonCallState = OPEN) {
  const next = (patch: Partial<LessonCallState>) => aLessonCallState({ ...base, ...patch });
  const ring = (state: LessonRingState) => ({
    ...{ id: RING_ID, state, created_at: '2026-12-18T10:04:00.000Z' },
    ended_at: state === 'ringing' ? null : '2026-12-18T10:04:30.000Z',
  });
  return {
    rang: (state: LessonRingState) =>
      next({ last: ring(state), rings_left: Math.max(base.rings_left - 1, 0) }),
    refused: (refusal: LessonCallRefusal) => next({ can_ring: false, refusal }),
    spent: () => next({ can_ring: false, refusal: 'daily_limit', rings_left: 0 }),
    build: (): LessonCallState => base,
  };
}
