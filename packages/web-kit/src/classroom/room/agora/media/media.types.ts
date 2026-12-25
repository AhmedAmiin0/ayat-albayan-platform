import type { IAgoraRTCClient, ILocalTrack } from 'agora-rtc-sdk-ng/esm';
import type { MediaChoice, MediaFailure } from '@ab/web-kit/classroom/room/components/room-types';

/** How one kind of device is opened, and how it rests. */
export interface DeviceKit<T extends ILocalTrack> {
  create: (deviceId?: string) => Promise<T>;
  turn: (track: T, on: boolean) => Promise<void>;
}

export interface DevicePorts {
  client: IAgoraRTCClient;
  changed: () => void;
}

export interface TrackSlot<T extends ILocalTrack> {
  /** Opens and publishes the chosen device, or the default one. */
  open: (deviceId?: string) => Promise<void>;
  /** Unpublishes and closes it; the next turn opens it anew. */
  drop: () => Promise<void>;
  turn: (on: boolean, deviceId?: string) => Promise<void>;
  track: () => T | null;
  /** For good: the room is left. */
  close: () => void;
}

/** My microphone or my camera. */
export interface LocalDevice<T extends ILocalTrack> {
  /** Opens the device the first time; `deviceId` is the one the device check chose. */
  set: (on: boolean, deviceId?: string) => Promise<void>;
  isOn: () => boolean;
  track: () => T | null;
  close: () => void;
}

export interface LocalMedia<M extends ILocalTrack, C extends ILocalTrack> {
  mic: LocalDevice<M>;
  camera: LocalDevice<C>;
  /** Starts what the device check left on; what could not start comes back. */
  start: (choice: MediaChoice) => Promise<MediaFailure[]>;
  close: () => void;
}

export type RemoteKind = 'audio' | 'video';

export interface RemoteOptions {
  client: IAgoraRTCClient;
  /** This page's own screen: watched, it would show twice and play its sound back. */
  isMine: (uid: number) => boolean;
  /** Someone's video is on its way. */
  showed: (uid: number) => void;
  changed: () => void;
}

export interface PictureOptions {
  client: IAgoraRTCClient;
  /** Whether this uid is a person's own client: any other picture is a shared screen. */
  isCamera: (uid: number) => boolean;
}

/** The room's sound against the browser's autoplay rule. */
export interface Sound {
  isAllowed: () => boolean;
  /** Plays everyone again, inside a tap; rejects when the browser still refuses. */
  play: () => Promise<void>;
  stop: () => void;
}
