import type { LessonCallRefusal, LessonCallState, LessonRingState } from '@ab/schedule';

const AT = '2026-12-18T14:10:00.000Z';
const RING_ID = 'd0000000-0000-4000-8000-000000000001';

/** A ring state the server answers: free to ring, two left, no ring yet today. */
export function aRingState(state: Partial<LessonCallState> = {}) {
  const built: LessonCallState = {
    server_now: AT,
    can_ring: true,
    refusal: null,
    rings_left: 2,
    daily_max: 2,
    ring_seconds: 30,
    last: null,
    ...state,
  };
  return {
    refused: (refusal: LessonCallRefusal) =>
      aRingState({ ...built, can_ring: false, refusal, rings_left: 0 }),
    lastRing: (ring: LessonRingState) =>
      aRingState({ ...built, last: { id: RING_ID, state: ring, created_at: AT, ended_at: null } }),
    build: (): LessonCallState => built,
  };
}
