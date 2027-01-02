import type { Room } from 'livekit-client';
import { vi } from 'vitest';

// Test data only: one's own side of a livekit-client room, as its 2.22 source behaves. A closed
// camera keeps its publication, stops its track and is opened again by the next press; a refused
// restart leaves the stopped track behind.

type Handler = (...args: never[]) => void;

/** What the modules under test import from livekit-client, in its own words. */
export const livekitEvents = {
  RoomEvent: { TrackMuted: 'trackMuted', LocalTrackPublished: 'localTrackPublished' },
  TrackEvent: { Ended: 'ended', Restarted: 'restarted' },
  Track: { Source: { Camera: 'camera', Microphone: 'microphone' } },
  VideoPresets: { h720: { resolution: { width: 1280, height: 720 } } },
};

function emitter() {
  const handlers = new Map<string, Handler[]>();
  const on = (event: string, handler: Handler) => {
    handlers.set(event, [...(handlers.get(event) ?? []), handler]);
  };
  const emit = (event: string, ...args: unknown[]) =>
    handlers.get(event)?.forEach((handler) => handler(...(args as never[])));
  return { on, emit };
}

/** The browser's track: `ended` once stopped or taken, `muted` while the system holds it back. */
const mediaTrack = (facingMode?: string) => {
  const track = Object.assign(new EventTarget(), {
    readyState: 'live',
    muted: false,
    getSettings: () => ({ facingMode }),
    stop: () => void (track.readyState = 'ended'),
  });
  return track;
};

/** One own device: `open` answers each request to the browser for it. */
function ownDevice(source: string, tell: (event: string, ...args: unknown[]) => void) {
  const events = emitter();
  const open = vi.fn((_side?: string) => Promise.resolve());
  const own = {
    isMuted: true,
    published: false,
    side: 'user',
    mediaStreamTrack: mediaTrack('user'),
  };
  const fresh = async (side: string) => {
    own.mediaStreamTrack.stop();
    await open(side);
    own.side = side;
    own.mediaStreamTrack = mediaTrack(side);
    events.emit('restarted');
  };
  const track = {
    ...events,
    get mediaStreamTrack() {
      return own.mediaStreamTrack;
    },
    restartTrack: ({ facingMode = own.side }: { facingMode?: string } = {}) => fresh(facingMode),
  };
  const publication = {
    source,
    track,
    videoTrack: track,
    get isMuted() {
      return own.isMuted;
    },
  };
  const openUp = async () => {
    await fresh(own.side);
    own.isMuted = false;
    if (!own.published) tell('localTrackPublished', publication);
    own.published = true;
  };
  const shut = () => {
    if (source === 'camera') own.mediaStreamTrack.stop();
    own.isMuted = true;
    tell('trackMuted', publication, { isLocal: true });
  };
  const set = async (on: boolean) => {
    if (on !== own.isMuted) return;
    if (on) await openUp();
    else shut();
  };
  /** Closed by the server, or by livekit-client itself: nobody pressed. */
  const mute = () => void set(false);
  return { own, track, publication, open, set, mute };
}

export function fakeRoom() {
  const { on, emit } = emitter();
  const cam = ownDevice('camera', emit);
  const mic = ownDevice('microphone', emit);
  const BY_SOURCE: Record<string, typeof cam> = { camera: cam, microphone: mic };
  const room = {
    on: (event: string, handler: Handler) => {
      on(event, handler);
      return room;
    },
    localParticipant: {
      identity: 'me',
      isLocal: true,
      isSpeaking: false,
      isScreenShareEnabled: false,
      get trackPublications() {
        const all = [cam, mic].filter((device) => device.own.published);
        return new Map(all.map(({ publication }) => [publication.source, publication]));
      },
      get isCameraEnabled() {
        return !cam.own.isMuted;
      },
      get isMicrophoneEnabled() {
        return !mic.own.isMuted;
      },
      setCameraEnabled: vi.fn(cam.set),
      setMicrophoneEnabled: vi.fn(mic.set),
      getTrackPublication: (source: string) =>
        BY_SOURCE[source]?.own.published ? BY_SOURCE[source].publication : undefined,
    },
  };
  /** The device goes live without a press; returns its track, to let it end. */
  const publish = (source: string) => {
    const device = BY_SOURCE[source] ?? cam;
    Object.assign(device.own, { isMuted: false, published: true });
    emit('localTrackPublished', device.publication);
    return device.track;
  };
  return { room: room as unknown as Room, emit, publish, cam, mic };
}
