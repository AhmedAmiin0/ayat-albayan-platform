import type { CallConfigView } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { callSwitch, pollOf } from '@/features/messaging/calls/state/call-session-input';

const ICE = { urls: ['stun:x'] };
const config = (over: Partial<CallConfigView>): CallConfigView => ({
  enabled: true,
  available: true,
  canCall: true,
  iceServers: [ICE],
  ...over,
});

describe('callSwitch', () => {
  it('is on only when the server enables calls and the user may call', () => {
    expect(callSwitch(config({})).enabled).toBe(true);
    expect(callSwitch(config({ canCall: false })).enabled).toBe(false);
    expect(callSwitch(config({ enabled: false })).enabled).toBe(false);
    expect(callSwitch(undefined).enabled).toBe(false);
  });

  it('keeps the servers it is given; none loaded is one stable empty list', () => {
    expect(callSwitch(config({})).iceServers).toEqual([ICE]);
    expect(callSwitch(undefined).iceServers).toBe(callSwitch(undefined).iceServers);
    expect(callSwitch(undefined).iceServers).toEqual([]);
  });
});

describe('pollOf', () => {
  it('reads the polled rows and start; nothing polled is no rows at 0', () => {
    expect(pollOf({ rows: [], startedAt: 5 })).toEqual({ rows: [], startedAt: 5 });
    expect(pollOf(undefined)).toEqual({ rows: [], startedAt: 0 });
  });
});
