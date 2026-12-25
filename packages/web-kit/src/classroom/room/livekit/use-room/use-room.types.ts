import type { AppSide } from '@ab/catalog';
import type { RoomControl, RoomJoinResult } from '@ab/schedule';
import type { Dispatch, RefObject, SetStateAction } from 'react';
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

export interface RoomOptions {
  /** The device check's choice; none: the client's default, both on. */
  media?: MediaChoice | undefined;
  /** Whose app this is (staff by default): a failed join is worded for it. */
  side?: AppSide;
}

/** A press runs its job on the room's client; a device that refuses becomes a note. */
export type RunJob = (
  job: (client: RoomClient) => Promise<void>,
  source: MediaDevice | 'share',
) => void;

export interface DeviceToggles {
  /** What each button last asked for in this room; nothing: it was not pressed. */
  pressed: RefObject<Partial<MediaChoice>>;
  toggleMic: () => void;
  toggleCamera: () => void;
}

export interface RoomController extends DeviceToggles {
  snap: RoomSnapshot;
  /** The join's microphone and camera are on by now, or could not start. */
  mediaTried: boolean;
  /** Soft problems (mic denied, share failed): the call goes on. */
  notes: string[];
  /** The join itself failed, after its automatic retry. */
  failure: string | null;
  /** The call's SDK did not load: only a page reload fetches it again for sure. */
  reload: boolean;
  /** The browser refused the last try to play the room's sound. */
  audioFailed: boolean;
  toggleShare: () => void;
  enableAudio: () => void;
  leave: () => void;
  attach: (tileKey: string, el: HTMLVideoElement) => () => void;
  /** Data channel: survives a client swap because the listeners live in the hook. */
  sendData: (bytes: Uint8Array, opts: DataSendOptions) => void;
  onData: (listener: (packet: DataPacketIn) => void) => () => void;
  /** Tells the room of a mute or a share grant the API accepted (RoomClient.sendControl). */
  sendControl: (message: RoomControl) => Promise<void>;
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
  make: (join: RoomJoinResult) => RoomClient;
  /** Hooks a new client up to the room's listeners; returns the unhook. */
  wire: (client: RoomClient) => () => void;
}

export interface RoomConnection {
  client: RefObject<RoomClient | null>;
  snap: RoomSnapshot;
  mediaTried: boolean;
  notes: string[];
  setNotes: Dispatch<SetStateAction<string[]>>;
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
  join: Pick<RoomJoinResult, 'room' | 'token' | 'role' | 'agora'>;
}

export interface AudioPlay {
  /** The browser refused the last try. */
  failed: boolean;
  /** Asks the room to play its sound now (inside a tap). */
  play: () => void;
}

/** What brought the page back: the tab shows again, or the network returned. */
export type PageBack = 'visible' | 'online';
