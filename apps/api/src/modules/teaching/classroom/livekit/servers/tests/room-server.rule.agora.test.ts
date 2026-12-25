import { describe, expect, it } from 'vitest';
import {
  AGORA_KEEPS,
  AGORA_OPENS,
  agoraHasHours,
  asksForAgora,
  mayStayOnAgora,
} from '@/modules/teaching/classroom/livekit/servers/room-server.rule';

// docs/82 §1: every row must hold before a room opens on Agora.

const asking = { mode: 'agora', configured: true, engines: ['agora'] } as const;

describe('asksForAgora: the setting, the keys and the client', () => {
  it('holds when Agora is chosen, its keys are saved and the client can run it', () => {
    expect(asksForAgora(asking)).toBe(true);
  });

  it.each(['auto', 'cloud', 'local'] as const)('%s chosen: never Agora', (mode) => {
    expect(asksForAgora({ ...asking, mode })).toBe(false);
  });

  it('a missing key: not Agora', () => {
    expect(asksForAgora({ ...asking, configured: false })).toBe(false);
  });

  it('a phone or an old page, which sends no engine: not Agora', () => {
    expect(asksForAgora({ ...asking, engines: [] })).toBe(false);
  });
});

describe('agoraHasHours: the month', () => {
  const month = (used_minutes: number, unheard = false) => ({ used_minutes, unheard });

  it('is under the limit until exactly that many hours', () => {
    expect(agoraHasHours(month(0), 40)).toBe(true);
    expect(agoraHasHours(month(40 * 60 - 1), 40)).toBe(true);
    expect(agoraHasHours(month(40 * 60), 40)).toBe(false);
    expect(agoraHasHours(month(50 * 60), 40)).toBe(false);
  });

  it('a limit of zero hours is never', () => {
    expect(agoraHasHours(month(0), 0)).toBe(false);
  });

  it('hours nobody counts (no notification) are not under any limit', () => {
    expect(agoraHasHours(month(0, true), 40)).toBe(false);
  });
});

describe('mayStayOnAgora: a room already on it', () => {
  it('needs the keys and a client that can run it, whatever the setting says now', () => {
    expect(mayStayOnAgora({ configured: true, engines: ['agora'] })).toBe(true);
    expect(mayStayOnAgora({ configured: false, engines: ['agora'] })).toBe(false);
    expect(mayStayOnAgora({ configured: true, engines: [] })).toBe(false);
  });
});

describe("Agora's own answer about a room", () => {
  it('opens there only after an answer to a call signed with its key', () => {
    expect(AGORA_OPENS).toEqual({
      someone: true,
      nobody: true,
      absent: true,
      refused: false,
      unknown: false,
    });
  });

  it('leaves only on a refusal: no answer must not empty a running lesson', () => {
    expect(AGORA_KEEPS).toEqual({
      someone: true,
      nobody: true,
      absent: true,
      refused: false,
      unknown: true,
    });
  });
});
