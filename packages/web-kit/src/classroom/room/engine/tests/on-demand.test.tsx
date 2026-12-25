import type { RoomJoinResult } from '@ab/schedule';
import { render, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import '@ab/web-kit';
import { ClassroomRoom } from '@ab/web-kit/room';

const sdk = vi.hoisted(() => ({ loads: 0, connect: vi.fn(() => Promise.resolve()) }));

vi.mock('livekit-client', () => {
  sdk.loads += 1;
  class Room {
    localParticipant = {
      identity: 'me',
      isLocal: true,
      trackPublications: new Map(),
      setMicrophoneEnabled: () => Promise.resolve(),
      setCameraEnabled: () => Promise.resolve(),
      publishData: () => Promise.resolve(),
    };
    remoteParticipants = new Map();
    canPlaybackAudio = true;
    connect = sdk.connect;
    startAudio = () => Promise.resolve();
    disconnect = vi.fn();
    on() {
      return this;
    }
    off() {
      return this;
    }
  }
  const RoomEvent = new Proxy({}, { get: (_t, k) => String(k) });
  return { Room, RoomEvent, DisconnectReason: {}, Track: { Source: {} } };
});

const JOIN: RoomJoinResult = {
  url: 'wss://lk.test',
  token: 'tok',
  room: 'lesson-1',
  role: 'teacher',
};

describe('livekit-client on the web', () => {
  it('stays out of every page until a room opens, then connects through it', async () => {
    expect(sdk.loads).toBe(0);
    render(<ClassroomRoom join={JOIN} />);
    await waitFor(() => expect(sdk.connect).toHaveBeenCalledWith('wss://lk.test', 'tok'));
    expect(sdk.loads).toBe(1);
  });
});
