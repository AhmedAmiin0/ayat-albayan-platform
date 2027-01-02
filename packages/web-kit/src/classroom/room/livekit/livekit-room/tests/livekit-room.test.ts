import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createLivekitRoom } from '@ab/web-kit/classroom/room/livekit/livekit-room/livekit-room';

type Handler = (...a: unknown[]) => void;
const fake = vi.hoisted(() => ({
  handlers: new Map<string, Handler>(),
  connect: vi.fn(),
  mic: vi.fn(),
  cam: vi.fn(),
}));

vi.mock('livekit-client', () => {
  class Room {
    localParticipant = {
      identity: 'me',
      isLocal: true,
      isSpeaking: false,
      isMicrophoneEnabled: false,
      isCameraEnabled: false,
      isScreenShareEnabled: false,
      trackPublications: new Map(),
      setMicrophoneEnabled: fake.mic,
      setCameraEnabled: fake.cam,
      getTrackPublication: () => undefined,
      // A first opening asks the browser here.
      createTracks: async ({ audio, video }: { audio?: unknown; video?: unknown }) => {
        await (audio ? fake.mic(audio) : fake.cam(video));
        return [];
      },
    };
    remoteParticipants = new Map();
    canPlaybackAudio = true;
    connect = fake.connect;
    startAudio = () => Promise.resolve();
    disconnect = vi.fn();
    on(ev: string, h: Handler) {
      fake.handlers.set(ev, h);
      return this;
    }
  }
  const RoomEvent = new Proxy({}, { get: (_t, k) => String(k) });
  return {
    Room,
    RoomEvent,
    DisconnectReason: {
      DUPLICATE_IDENTITY: 'dup',
      CLIENT_INITIATED: 'client',
      ROOM_DELETED: 'deleted',
      ROOM_CLOSED: 'closed',
    },
    Track: { Source: {} },
  };
});

describe('createLivekitRoom', () => {
  beforeEach(() => {
    fake.handlers.clear();
    fake.connect.mockResolvedValue(undefined);
    fake.mic.mockResolvedValue(undefined);
    fake.cam.mockResolvedValue(undefined);
  });

  it('redraws once a remote track is unpublished, so a stopped share leaves no tile', () => {
    createLivekitRoom();
    expect(fake.handlers.has('TrackUnpublished')).toBe(true);
    expect(fake.handlers.has('TrackPublished')).toBe(true);
  });

  it('connects, starts mic then camera, and reports the ones that failed', async () => {
    const denied = new Error('no');
    fake.mic.mockRejectedValue(denied);
    const c = createLivekitRoom();
    const failed = vi.fn();
    c.onFailed(failed);
    await c.connect('wss://x', 'tok');
    expect(fake.connect).toHaveBeenCalledWith('wss://x', 'tok');
    expect(failed.mock.calls).toEqual([[{ device: 'mic', error: denied }]]);
    expect(c.snapshot().status).toBe('connected');
  });

  it('is connected before the mic and camera start, so the data channel listens at once', async () => {
    let statusAtMic = '';
    const c = createLivekitRoom();
    fake.mic.mockImplementation(async () => {
      statusAtMic = c.snapshot().status;
    });
    await c.connect('wss://x', 'tok');
    expect(statusAtMic).toBe('connected');
  });

  it('starts only what the device check left on, on the chosen device', async () => {
    const c = createLivekitRoom();
    const failed = vi.fn();
    c.onFailed(failed);
    await c.connect('wss://x', 'tok', { mic: true, cam: false, micId: 'usb' });
    expect(fake.mic).toHaveBeenCalledWith({ deviceId: 'usb' });
    expect(fake.cam).not.toHaveBeenCalled();
    expect(failed).not.toHaveBeenCalled();
  });

  it('maps a room ended for everyone (ROOM_DELETED) to closed', () => {
    const c = createLivekitRoom();
    fake.handlers.get('Disconnected')?.('deleted');
    expect(c.snapshot().status).toBe('closed');
  });

  it('maps the server closing the room (ROOM_CLOSED) to closed too', () => {
    const c = createLivekitRoom();
    fake.handlers.get('Disconnected')?.('closed');
    expect(c.snapshot().status).toBe('closed');
  });

  it('maps DUPLICATE_IDENTITY to its own status, any other disconnect to ended', () => {
    const c = createLivekitRoom();
    fake.handlers.get('Disconnected')?.('dup');
    expect(c.snapshot().status).toBe('duplicate');
    fake.handlers.get('Disconnected')?.('client');
    expect(c.snapshot().status).toBe('ended');
  });

  it('says when the server answered the join, before the media connect', () => {
    const c = createLivekitRoom();
    expect(c.snapshot().signalled).toBe(false);
    fake.handlers.get('SignalConnected')?.();
    expect(c.snapshot()).toMatchObject({ signalled: true, status: 'connecting' });
  });

  it('goes reconnecting and back', () => {
    const c = createLivekitRoom();
    const seen: string[] = [];
    c.subscribe((s) => seen.push(s.status));
    fake.handlers.get('Reconnecting')?.();
    fake.handlers.get('Reconnected')?.();
    expect(seen).toEqual(['reconnecting', 'connected']);
  });
});
