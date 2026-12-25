import { vi } from 'vitest';
import { FakeEmitter } from './fake-emitter';
import { FakeTrack } from './fake-track';

type Kind = 'audio' | 'video';

export interface FakeUser {
  uid: number;
  hasAudio: boolean;
  hasVideo: boolean;
  audioTrack?: FakeTrack | undefined;
  videoTrack?: FakeTrack | undefined;
}

const FLAGS = { audio: 'hasAudio', video: 'hasVideo' } as const;
const TRACKS = { audio: 'audioTrack', video: 'videoTrack' } as const;

/** One client of the SDK; the methods in the middle play the people of the channel. */
export class FakeRtc extends FakeEmitter {
  remoteUsers: FakeUser[] = [];
  join = vi.fn((..._args: unknown[]): Promise<number> => Promise.resolve(1));
  leave = vi.fn(() => Promise.resolve());
  publish = vi.fn((_track: FakeTrack) => Promise.resolve());
  unpublish = vi.fn((_track: FakeTrack) => Promise.resolve());
  enableDualStream = vi.fn(() => Promise.resolve());
  setLowStreamParameter = vi.fn();
  setRemoteVideoStreamType = vi.fn((_uid: number, _type: number) => Promise.resolve());
  setStreamFallbackOption = vi.fn((_uid: number, _type: number) => Promise.resolve());
  enableAudioVolumeIndicator = vi.fn();
  renewToken = vi.fn((_token: string) => Promise.resolve());
  sendStreamMessage = vi.fn((_packet: Uint8Array, _retry: boolean) => Promise.resolve());

  /** The SDK gives a person's track back when their sound or picture returns. */
  private readonly given = new Map<string, FakeTrack>();

  subscribe = vi.fn((user: FakeUser, kind: Kind) => {
    const key = `${kind}-${user.uid}`;
    const track = this.given.get(key) ?? new FakeTrack(`remote-${kind}`);
    this.given.set(key, track);
    user[TRACKS[kind]] = track;
    return Promise.resolve(track);
  });

  config: unknown;

  constructor(config?: unknown) {
    super();
    this.config = config;
  }

  comes(uid: number): FakeUser {
    const user: FakeUser = { uid, hasAudio: false, hasVideo: false };
    this.remoteUsers.push(user);
    this.emit('user-joined', user);
    return user;
  }

  shows(user: FakeUser, kind: Kind): void {
    user[FLAGS[kind]] = true;
    this.emit('user-published', user, kind);
  }

  hides(user: FakeUser, kind: Kind): void {
    user[FLAGS[kind]] = false;
    user[TRACKS[kind]] = undefined;
    this.emit('user-unpublished', user, kind);
  }

  goes(user: FakeUser): void {
    this.remoteUsers = this.remoteUsers.filter((other) => other !== user);
    this.emit('user-left', user, 'Quit');
  }

  /** Agora's words for the connection: DISCONNECTED carries why. */
  turns(state: string, reason?: string): void {
    this.emit('connection-state-change', state, 'CONNECTED', reason);
  }
}
