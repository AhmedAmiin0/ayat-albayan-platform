import { describe, expect, it } from 'vitest';
import { sessionStep } from './session-step';

describe('sessionStep', () => {
  it('a sign-out forgets the user and drops the subscription', () => {
    const step = sessionStep({ event: 'SIGNED_OUT', prev: 'u1', next: null });
    expect(step).toEqual({ userId: null, drop: true, rebind: false });
  });

  it('a load with a session re-binds and keeps the user', () => {
    const step = sessionStep({ event: 'INITIAL_SESSION', prev: null, next: 'u1' });
    expect(step).toEqual({ userId: 'u1', drop: false, rebind: true });
  });

  it('a load without a session keeps nothing and re-binds nothing', () => {
    const step = sessionStep({ event: 'INITIAL_SESSION', prev: null, next: null });
    expect(step).toEqual({ userId: null, drop: false, rebind: false });
  });

  it('another person signing in drops the previous subscription', () => {
    const step = sessionStep({ event: 'SIGNED_IN', prev: 'u1', next: 'u2' });
    expect(step).toEqual({ userId: 'u2', drop: true, rebind: false });
  });

  it('the same person signing in again, or a first sign-in, drops nothing', () => {
    expect(sessionStep({ event: 'SIGNED_IN', prev: 'u1', next: 'u1' }).drop).toBe(false);
    expect(sessionStep({ event: 'SIGNED_IN', prev: null, next: 'u1' }).drop).toBe(false);
  });

  it('a refresh without a session keeps the known user', () => {
    const step = sessionStep({ event: 'TOKEN_REFRESHED', prev: 'u1', next: null });
    expect(step).toEqual({ userId: 'u1', drop: false, rebind: false });
  });
});
