import { describe, expect, it } from 'vitest';
import {
  mayLeaveCloud,
  unheardSendsLocal,
  wantedServer,
} from '@/modules/teaching/classroom/livekit/servers/room-server.rule';

const state = (used_minutes: number, unheard = false) => ({ used_minutes, unheard });
const auto = (used: number, over: { limitHours?: number; unheard?: boolean } = {}) =>
  wantedServer({
    mode: 'auto',
    limitHours: over.limitHours ?? 82,
    state: state(used, over.unheard),
  });

describe('wantedServer', () => {
  it('auto: LiveKit Cloud under the limit, our server from 82 hours exactly', () => {
    expect(auto(0)).toBe('cloud');
    expect(auto(82 * 60 - 1)).toBe('cloud');
    expect(auto(82 * 60)).toBe('local');
    expect(auto(90 * 60)).toBe('local');
  });

  it('auto with a limit of zero hours never uses LiveKit Cloud', () => {
    expect(auto(0, { limitHours: 0 })).toBe('local');
  });

  it('auto: hours nobody counts (no webhook) go to our server', () => {
    expect(auto(0, { unheard: true })).toBe('local');
  });

  it('agora: a room it may not open goes where auto would put it (docs/81 §1)', () => {
    const agora = (used: number, unheard = false) =>
      wantedServer({ mode: 'agora', limitHours: 82, state: state(used, unheard) });
    expect(agora(0)).toBe('cloud');
    expect(agora(82 * 60)).toBe('local');
    expect(agora(0, true)).toBe('local');
  });

  it('a picked server wins over the hours', () => {
    const limitHours = 82;
    const over = state(90 * 60, true);
    expect(wantedServer({ mode: 'cloud', limitHours, state: over })).toBe('cloud');
    expect(wantedServer({ mode: 'local', limitHours, state: state(0) })).toBe('local');
  });
});

describe('unheardSendsLocal', () => {
  it('is true only where the hours choose the server', () => {
    const modes = ['auto', 'agora', 'cloud', 'local'] as const;
    const at = (unheard: boolean) =>
      modes.map((mode) => unheardSendsLocal({ mode, limitHours: 82, state: state(0, unheard) }));
    expect(at(true)).toEqual([true, true, false, false]);
    expect(at(false)).toEqual([false, false, false, false]);
  });
});

describe('mayLeaveCloud', () => {
  const now = new Date('2026-12-20T16:00:00.000Z');
  const pinned = (at: string | null) => ({ server: 'cloud' as const, pinned_at: at, ...state(0) });

  it('only towards our server, and only two minutes after the first join', () => {
    expect(mayLeaveCloud(pinned('2026-12-20T15:57:00Z'), 'local', now)).toBe(true);
    expect(mayLeaveCloud(pinned('2026-12-20T15:58:00Z'), 'local', now)).toBe(false);
    expect(mayLeaveCloud(pinned('2026-12-20T15:00:00Z'), 'cloud', now)).toBe(false);
    expect(mayLeaveCloud(pinned(null), 'local', now)).toBe(false);
  });
});
