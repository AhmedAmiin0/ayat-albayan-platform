import { describe, expect, it } from 'vitest';
import {
  ringCalleeSchema,
  ringPushDataSchema,
  ringStartedSchema,
  ringStateSchema,
} from '../lesson-ring.schemas';

const R = '33333333-3333-4333-8333-333333333333';
const L = '22222222-2222-4222-8222-222222222222';
const S = '11111111-1111-4111-8111-111111111111';
const AT = '2026-12-24T18:00:00.000Z';
const callee = { student_id: S, name: 'أحمد', code: 'AB-1001', left: 2, last: null, refusal: null };

describe('lesson ring contracts', () => {
  it('reads a state with the window edges the client re-reads at', () => {
    const state = { server_now: AT, starts_at: AT, ends_at: AT, callees: [callee] };
    expect(ringStateSchema.parse(state)).toEqual(state);
  });

  it('keeps the rings left between 0 and 2, and 0 or 1 after a ring', () => {
    expect(ringCalleeSchema.safeParse({ ...callee, left: 3 }).success).toBe(false);
    const ring = { id: R, status: 'ringing', expires_at: AT };
    expect(ringStartedSchema.safeParse({ server_now: AT, ring, left: 2 }).success).toBe(false);
    expect(ringStartedSchema.parse({ server_now: AT, ring, left: 1 }).left).toBe(1);
  });

  it('names only the known refusals', () => {
    expect(ringCalleeSchema.safeParse({ ...callee, refusal: 'busy' }).success).toBe(false);
    expect(ringCalleeSchema.parse({ ...callee, refusal: 'ring_limit' }).refusal).toBe('ring_limit');
  });

  it('tells a ring push from every other push by its kind', () => {
    const data = { kind: 'lesson_ring_call', ringId: R, lessonId: L, studentId: S };
    expect(ringPushDataSchema.parse(data)).toEqual(data);
    expect(ringPushDataSchema.safeParse({ ...data, kind: 'lesson_attend_ring' }).success).toBe(
      false,
    );
  });
});
