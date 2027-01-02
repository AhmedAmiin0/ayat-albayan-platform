import type { AppSide } from '@ab/catalog';
import type { RoomJoinResult } from '@ab/schedule';
import type { RefObject } from 'react';
import type { DeviceTrouble } from '@ab/web-kit/classroom/room/device-trouble';
import type {
  DataPacketIn,
  DataSendOptions,
  MediaChoice,
  MediaDevice,
  MediaFailure,
  ModeratedEvent,
  RoomClient,
  RoomPresence,
  RoomSender,
  RoomSnapshot,
} from '@ab/web-kit/classroom/room/components/room-types';
import type { PressMemory } from './press-memory';

export interface RoomOptions {
  /** The device check's choice; none: the client's default, both on. */
  media?: MediaChoice | undefined;
  /** Whose app this is (staff by default): a failed join is worded for it. */
  side?: AppSide;
  /** The page's memory of the last presses: a room it opens again starts with them. */
  presses?: PressMemory | undefined;
}

/** The device choice a join is given; empty: the client's default, both on. */
export type JoinMedia = readonly [] | readonly [MediaChoice];

export interface PressedDevices {
  /** The page's own choice with what the buttons were last pressed to over it. */
  over: (own: JoinMedia) => JoinMedia;
  toggle: (device: MediaDevice, client: RoomClient) => Promise<void>;
}

export interface RoomController {
  snap: RoomSnapshot;
  /** Soft problems (share failed, camera not turned): the call goes on. */
  notes: string[];
  /** What keeps one's own microphone or camera shut, if anything. */
  troubles: readonly DeviceTrouble[];
  /** Presses the troubled devices on again. */
  retryDevices: () => void;
  /** Goes on without them. */
  closeTroubles: () => void;
  /** The join itself failed, after its automatic retry. */
  failure: string | null;
  /** The call's SDK did not load: only a page reload fetches it again for sure. */
  reload: boolean;
  /** The browser refused the last try to play the room's sound. */
  audioFailed: boolean;
  toggleMic: () => void;
  toggleCamera: () => void;
  turnCamera: () => void;
  toggleShare: () => void;
  enableAudio: () => void;
  leave: () => void;
  attach: (tileKey: string, el: HTMLVideoElement) => () => void;
  /** Data channel: survives a client swap because the listeners live in the hook. */
  sendData: (bytes: Uint8Array, opts: DataSendOptions) => void;
  onData: (listener: (packet: DataPacketIn) => void) => () => void;
  /** The other participants now, then each who connects or leaves (survives a client swap). */
  participants: () => RoomSender[];
  onPresence: (listener: (e: RoomPresence) => void) => () => void;
  /** A staff member muted my microphone or camera. */
  onModerated: (listener: (e: ModeratedEvent) => void) => () => void;
  /** The whiteboard's canvas track as the screen share; null stops it. */
  setBoardTrack: (track: MediaStreamTrack | null) => void;
}

/** Why a join attempt failed: it was still connecting at the deadline, or connect() rejected. */
export type JoinFault = { kind: 'timeout' } | { kind: 'error'; error: unknown };

export interface ConnectWatch {
  connect: () => Promise<MediaFailure[]>;
  /** Starts the deadline: the time an engine's SDK takes to download is not the server's. */
  whenOpen: (arm: () => void) => void;
  /** Asked at the deadline: is the join still waiting for the server? */
  stalled: () => boolean;
  /** Connected; the mic and camera that could not start. */
  onJoined: (fails: MediaFailure[]) => void;
  /** At most once per attempt. */
  onFault: (fault: JoinFault) => void;
}

export interface ConnectionInput extends RoomOptions {
  join: RoomJoinResult;
  make: () => RoomClient;
  /** What a try starts with, asked as it starts. */
  startWith: PressedDevices['over'];
  /** Hooks a new client up to the room's listeners; returns the unhook. */
  wire: (client: RoomClient) => () => void;
  /** Joined, but these devices did not open. */
  onFailed: (failures: readonly MediaFailure[]) => void;
}

export interface RoomConnection {
  client: RefObject<RoomClient | null>;
  snap: RoomSnapshot;
  failure: string | null;
  reload: boolean;
  /** Ends this attempt's watch first: a join cancelled by leaving is not a failure to retry. */
  leave: () => void;
}

export interface JoinRunInput {
  join: RoomJoinResult;
  side: AppSide;
  client: RefObject<RoomClient | null>;
}

/** Which attempt is on, and the failed screen's words once the retries are spent. */
export interface JoinRun {
  attempt: number;
  failure: string | null;
  /** Joining again needs a page reload. */
  reload: boolean;
  /** The watchdog's report of this attempt: retry it, or show the failed screen. */
  fail: (fault: JoinFault) => void;
}

/** A client's snapshot with the attempt it belongs to. */
export interface SeenSnapshot {
  attempt: number;
  snap: RoomSnapshot;
}

export interface AudioUnlock {
  /** The browser refused to play the room's sound (snapshot canPlayAudio false). */
  blocked: boolean;
  client: RefObject<RoomClient | null>;
  join: Pick<RoomJoinResult, 'room' | 'token' | 'role'>;
}

export interface AudioPlay {
  /** The browser refused the last try. */
  failed: boolean;
  /** Asks the room to play its sound now (inside a tap). */
  play: () => void;
}

/** What brought the page back: the tab shows again, or the network returned. */
export type PageBack = 'visible' | 'online';
