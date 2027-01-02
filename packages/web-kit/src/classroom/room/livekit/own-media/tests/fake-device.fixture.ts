import { vi } from 'vitest';

// Test data only: one's own device in a livekit-client room, as its 2.22 source behaves. A closed
// camera keeps its publication, stops its track and is opened again by the next press. A refused
// restart leaves the stopped track behind; one closed during a restart still gets its new track.

export type Handler = (...args: never[]) => void;
type Tell = (event: string, ...args: unknown[]) => void;

export function emitter() {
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
export function fakeDevice(source: string, tell: Tell) {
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
    stop: () => own.mediaStreamTrack.stop(),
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
  /** livekit's two steps of a first opening: the browser's track, then its place in the room. */
  const create = async () => {
    await fresh(own.side);
    return track;
  };
  const publish = () => {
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
    if (on) {
      await create();
      publish();
    } else shut();
  };
  /** Closed by the server, or by livekit-client itself: nobody pressed. */
  const mute = () => void set(false);
  return { own, track, publication, open, create, publish, set, mute };
}
