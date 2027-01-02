import type { RoomJoinResult } from '@ab/schedule';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { fakeClient } from '@ab/web-kit/classroom/room/livekit/fake-client';
import { useRoom } from '@ab/web-kit/classroom/room/livekit/use-room';

const JOIN: RoomJoinResult = { url: 'wss://lk', token: 't', room: 'lesson-1', role: 'teacher' };

function open() {
  const client = fakeClient();
  const detach = vi.fn();
  const attachVideo = vi.fn(() => detach);
  const make = () => Object.assign(client, { attachVideo });
  const { result, unmount } = renderHook(() => useRoom(JOIN, make));
  return { client, result, unmount, attachVideo, detach };
}

describe('useRoom: sharing', () => {
  it('a board that could not be shared says so, and the next press clears it', async () => {
    const { client, result } = open();
    client.setBoardTrack.mockRejectedValueOnce(new Error('no'));
    await act(async () => result.current.setBoardTrack(null));
    expect(result.current.notes).toEqual([t.classroom.error.share_failed]);
    await act(async () => result.current.toggleShare());
    expect(client.setShare).toHaveBeenCalledWith(true);
    expect(result.current.notes).toEqual([]);
  });
});

describe('useRoom: the pictures', () => {
  it('hands a tile’s element to the client, and nothing once the room is gone', () => {
    const { result, unmount, attachVideo, detach } = open();
    const el = document.createElement('video');
    const { attach, participants, toggleMic } = result.current;
    attach('maryam', el)();
    expect(attachVideo).toHaveBeenCalledWith('maryam', el);
    expect(detach).toHaveBeenCalledOnce();
    unmount();
    expect(attach('maryam', el)).not.toThrow();
    expect(attachVideo).toHaveBeenCalledOnce();
    expect(participants()).toEqual([]);
    expect(toggleMic).not.toThrow();
  });
});
