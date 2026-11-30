import type { ActiveCallView, CallConfigView } from '@ab/shared';
import { ON } from './call-test-kit';
import { activeOf, callsOn, iceOf, ringsHere } from './call-gates';

describe('call gates', () => {
  it('calls are on only when enabled and allowed to call', () => {
    expect(callsOn(ON)).toBe(true);
    expect(callsOn({ ...ON, canCall: false })).toBe(false);
    expect(callsOn({ ...ON, enabled: false })).toBe(false);
    expect(callsOn(undefined)).toBe(false);
  });

  it('an incoming call rings unless it is the silenced one', () => {
    const row = { id: 'c1' };
    expect(ringsHere(row, null)).toBe(true);
    expect(ringsHere(row, 'c2')).toBe(true);
    expect(ringsHere(row, 'c1')).toBe(false);
    expect(ringsHere(undefined, null)).toBe(false);
  });

  it('no config means no ICE servers', () => {
    const config: CallConfigView = ON;
    expect(iceOf(config)).toBe(config.iceServers);
    expect(iceOf(undefined)).toEqual([]);
  });

  it('no answer yet reads as no rows from time zero', () => {
    const rows: readonly ActiveCallView[] = [];
    expect(activeOf(undefined)).toEqual({ rows: [], startedAt: 0 });
    expect(activeOf({ rows, startedAt: 5 })).toEqual({ rows, startedAt: 5 });
  });
});
