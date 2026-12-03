import type { Room } from 'livekit-client';
import { describe, expect, it, vi } from 'vitest';
import { joinRoom } from '@ab/web-kit/classroom/room/livekit/livekit-room/join-room';

function fakeRoom() {
  const calls: string[] = [];
  const mic = vi.fn(() => Promise.resolve());
  const cam = vi.fn(() => Promise.resolve());
  const room = {
    connect: vi.fn(() => {
      calls.push('connect');
      return Promise.resolve();
    }),
    startAudio: vi.fn(() => Promise.reject(new Error('blocked'))),
    localParticipant: { setMicrophoneEnabled: mic, setCameraEnabled: cam },
  };
  return { room: room as unknown as Room, raw: room, mic, cam, calls };
}

describe('joinRoom', () => {
  it('connects first, and a blocked audio start does not fail the join', async () => {
    const f = fakeRoom();
    const media = { mic: false, cam: false };
    await expect(joinRoom(f.room, { url: 'wss://x', token: 't', media })).resolves.toEqual([]);
    expect(f.raw.connect).toHaveBeenCalledWith('wss://x', 't');
    expect(f.mic).not.toHaveBeenCalled();
    expect(f.cam).not.toHaveBeenCalled();
  });

  it('reports each device that failed and still starts the other', async () => {
    const f = fakeRoom();
    const denied = new Error('no');
    f.cam.mockRejectedValueOnce(denied);
    const media = { mic: true, cam: true, micId: 'usb', camId: 'front' };
    const failures = await joinRoom(f.room, { url: 'u', token: 't', media });
    expect(failures).toEqual([{ device: 'cam', error: denied }]);
    expect(f.mic).toHaveBeenCalledWith(true, { deviceId: 'usb' });
    expect(f.cam).toHaveBeenCalledWith(true, { deviceId: 'front' });
  });

  it('fails when the room cannot connect', async () => {
    const f = fakeRoom();
    f.raw.connect.mockRejectedValueOnce(new Error('down'));
    const media = { mic: true, cam: true };
    await expect(joinRoom(f.room, { url: 'u', token: 't', media })).rejects.toThrow('down');
    expect(f.mic).not.toHaveBeenCalled();
  });
});
