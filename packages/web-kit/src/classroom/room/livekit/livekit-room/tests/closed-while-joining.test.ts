import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createLivekitRoom } from '@ab/web-kit/classroom/room/livekit/livekit-room/livekit-room';

const fake = vi.hoisted(() => ({ connect: vi.fn(), mic: vi.fn(), cam: vi.fn() }));

vi.mock('livekit-client', () => {
  class Room {
    localParticipant = {
      identity: 'me',
      isLocal: true,
      trackPublications: new Map(),
      setMicrophoneEnabled: fake.mic,
      setCameraEnabled: fake.cam,
      getTrackPublication: () => undefined,
      // A first opening asks the browser here; the press is the same one to these tests.
      createTracks: async ({ audio }: { audio?: unknown }) => {
        await (audio ? fake.mic : fake.cam)(true);
        return [];
      },
    };
    remoteParticipants = new Map();
    connect = fake.connect;
    startAudio = () => Promise.resolve();
    on() {
      return this;
    }
  }
  const RoomEvent = new Proxy({}, { get: (_t, k) => String(k) });
  return { Room, RoomEvent, DisconnectReason: {}, Track: { Source: {} } };
});

const presses = { mic: fake.mic, cam: fake.cam };
const asked = (device: keyof typeof presses): unknown[] =>
  presses[device].mock.calls.map(([on]) => on);

/** A room whose media is not connected yet: `arrive` connects it. */
function joining() {
  let arrive: () => void = () => undefined;
  fake.connect.mockReturnValue(new Promise<void>((ok) => void (arrive = ok)));
  const room = createLivekitRoom();
  const joined = room.connect('wss://x', 'tok');
  const press = { mic: room.setMic, cam: room.setCamera };
  const arrived = async () => {
    arrive();
    await joined;
  };
  return { press, arrived };
}

describe('a device closed while the room still connects', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fake.mic.mockResolvedValue(undefined);
    fake.cam.mockResolvedValue(undefined);
  });

  it.each(['mic', 'cam'] as const)('stays closed once it is connected (%s)', async (device) => {
    const { press, arrived } = joining();
    await press[device](true);
    await press[device](false);
    await arrived();
    expect(asked(device)).toEqual([true, false]);
  });

  it('starts when it was opened again before the room connected', async () => {
    const { press, arrived } = joining();
    await press.mic(false);
    await press.mic(true);
    await arrived();
    expect(asked('mic')).toEqual([false, true, true]);
  });

  it('leaves the other device as it was chosen', async () => {
    const { press, arrived } = joining();
    await press.mic(false);
    await arrived();
    expect(asked('cam')).toEqual([true]);
  });

  it('leaves a camera closed that was closed at the microphone question', async () => {
    const { press, arrived } = joining();
    fake.mic.mockImplementation(() => press.cam(false));
    await arrived();
    expect(asked('cam')).toEqual([false]);
  });
});
