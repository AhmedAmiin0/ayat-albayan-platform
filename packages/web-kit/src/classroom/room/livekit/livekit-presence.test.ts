import type { Room } from 'livekit-client';
import { describe, expect, it, vi } from 'vitest';
import { listenPresence, presentIn } from './livekit-presence';

vi.mock('livekit-client', () => ({
  RoomEvent: { ParticipantConnected: 'participantConnected', ParticipantDisconnected: 'participantDisconnected' },
}));

type Handler = (p: { identity: string; metadata?: string }) => void;

function fakeRoom() {
  const handlers = new Map<string, Handler>();
  const remoteParticipants = new Map([
    ['t-1', { identity: 't-1', metadata: '{"role":"teacher"}' }],
    ['x-1', { identity: 'x-1', metadata: 'not json' }],
  ]);
  const room = {
    remoteParticipants,
    on: (ev: string, h: Handler) => void handlers.set(ev, h),
    off: (ev: string) => void handlers.delete(ev),
  };
  return { room: room as unknown as Room, handlers };
}

describe('livekit presence', () => {
  it('lists the other participants with the role from their token metadata', () => {
    expect(presentIn(fakeRoom().room)).toEqual([
      { identity: 't-1', role: 'teacher' },
      { identity: 'x-1', role: null },
    ]);
  });

  it('tells each join and leave until the unsubscribe', () => {
    const { room, handlers } = fakeRoom();
    const seen = vi.fn();
    const off = listenPresence(room, seen);
    handlers.get('participantConnected')?.({ identity: 'g-1', metadata: '{"role":"guardian"}' });
    handlers.get('participantDisconnected')?.({ identity: 'g-1', metadata: '{"role":"guardian"}' });
    off();
    expect(seen.mock.calls.map(([e]) => e)).toEqual([
      { t: 'joined', who: { identity: 'g-1', role: 'guardian' } },
      { t: 'left', who: { identity: 'g-1', role: 'guardian' } },
    ]);
    expect(handlers.size).toBe(0);
  });
});
