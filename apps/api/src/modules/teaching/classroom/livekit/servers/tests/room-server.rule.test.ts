import { describe, expect, it } from 'vitest';
import type { RoomLook } from '@/modules/teaching/classroom/livekit/servers/room-server.schemas';
import type { RoomServerState } from '@/modules/teaching/classroom/livekit/servers';
import {
  leavesCloud,
  mayLeaveCloud,
  wantedServer,
} from '@/modules/teaching/classroom/livekit/servers/room-server.rule';
import { stateOf } from './room-servers.fakes';

type Over = Partial<RoomServerState>;
const auto = (state: Over, limitHours = 82) =>
  wantedServer({ mode: 'auto', limitHours, state: stateOf(state) });

describe('wantedServer', () => {
  it('auto: LiveKit Cloud under the limit, our server from 82 hours exactly', () => {
    expect(auto({})).toBe('cloud');
    expect(auto({ used_minutes: 82 * 60 - 1 })).toBe('cloud');
    expect(auto({ used_minutes: 82 * 60 })).toBe('local');
    expect(auto({ used_minutes: 90 * 60 })).toBe('local');
  });

  it('auto with a limit of zero hours never uses LiveKit Cloud', () => {
    expect(auto({}, 0)).toBe('local');
  });

  it('auto: hours nobody counts (no webhook) go to our server', () => {
    expect(auto({ unheard: true })).toBe('local');
  });

  it('a picked server wins over the hours', () => {
    const over = stateOf({ used_minutes: 90 * 60, unheard: true });
    expect(wantedServer({ mode: 'cloud', limitHours: 82, state: over })).toBe('cloud');
    expect(wantedServer({ mode: 'local', limitHours: 82, state: stateOf() })).toBe('local');
  });
});

describe('mayLeaveCloud: is LiveKit Cloud asked who is inside', () => {
  const may = (mode: 'auto' | 'cloud' | 'local', state: Over = {}) =>
    mayLeaveCloud({ mode, limitHours: 82, state: stateOf(state) });

  it('when our server is wanted, or when this person could not get in', () => {
    expect(may('local')).toBe(true);
    expect(may('auto', { used_minutes: 82 * 60 })).toBe(true);
    expect(may('auto', { tried: true })).toBe(true);
    expect(may('auto')).toBe(false);
    expect(may('cloud', { tried: true, used_minutes: 90 * 60 })).toBe(false);
  });
});

describe('leavesCloud', () => {
  const leaves =
    (cloud: RoomLook, want: 'cloud' | 'local', local: RoomLook = 'empty') =>
    (state: Over) =>
      leavesCloud({ cloud, local }, want, stateOf({ quiet: false, ...state }));

  it('never while someone is inside, whatever else is true', () => {
    expect(leaves('people', 'local')({ tried: true, quiet: true })).toBe(false);
  });

  it('at once when LiveKit Cloud refuses calls: nobody new can join there', () => {
    expect(leaves('refused', 'local')({})).toBe(true);
    expect(leaves('refused', 'cloud')({ others_waiting: true })).toBe(true);
  });

  it('with no answer only for someone who could not get in', () => {
    expect(leaves('silent', 'local')({ quiet: true })).toBe(false);
    expect(leaves('silent', 'local')({ tried: true })).toBe(true);
  });

  it('with no answer, one who gave up after a single try does not hold the others there', () => {
    const others = { others_waiting: true, just_left: true };
    expect(leaves('silent', 'cloud')({ tried: true, ...others })).toBe(true);
  });

  it.each(['silent', 'refused'] as const)('never while our own server is %s', (local) => {
    expect(leaves('empty', 'cloud', local)({ tried: true })).toBe(false);
    expect(leaves('empty', 'local', local)({ quiet: true })).toBe(false);
    expect(leaves('refused', 'local', local)({})).toBe(false);
  });

  it('empty and quiet: only towards the wanted server', () => {
    expect(leaves('empty', 'local')({ quiet: true })).toBe(true);
    expect(leaves('empty', 'local')({})).toBe(false);
    expect(leaves('empty', 'cloud')({ quiet: true })).toBe(false);
  });

  it('empty for someone who could not get in, unless another is on the way in or back', () => {
    expect(leaves('empty', 'cloud')({ tried: true })).toBe(true);
    expect(leaves('empty', 'local')({ tried: true, others_waiting: true })).toBe(false);
    expect(leaves('empty', 'local')({ tried: true, just_left: true })).toBe(false);
  });
});
