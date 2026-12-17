import type { RoomJoinResult } from '@ab/schedule';
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { fakeClient } from '@ab/web-kit/classroom/room/livekit/fake-client';
import { useRoom } from '@ab/web-kit/classroom/room/livekit/use-room/use-room';

const JOIN: RoomJoinResult = { url: 'wss://lk.test', token: 'tok', room: 'lesson-1', role: 'teacher' };
const GUARDIAN = { identity: 'g-1', role: 'guardian' } as const;

describe('useRoom presence', () => {
  it('lists who is here and passes on joins and leaves until the unsubscribe', () => {
    const c = fakeClient();
    const make = () => c;
    const { result } = renderHook(() => useRoom(JOIN, make));
    const seen = vi.fn();
    const off = result.current.onPresence(seen);
    c.presence({ t: 'joined', who: GUARDIAN });
    expect(result.current.participants()).toEqual([GUARDIAN]);
    c.presence({ t: 'left', who: GUARDIAN });
    off();
    c.presence({ t: 'joined', who: GUARDIAN });
    expect(seen.mock.calls.map(([e]) => e.t)).toEqual(['joined', 'left']);
  });
});
