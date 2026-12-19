import type { RoomJoinResult } from '@ab/schedule';
import type { Dispatch, RefObject, SetStateAction } from 'react';
import type {
  DataPacketIn,
  DataSendOptions,
  MediaChoice,
  MediaFailure,
  ModeratedEvent,
  RoomClient,
  RoomPresence,
  RoomSender,
  RoomSnapshot,
  RoomStatus,
} from '@ab/web-kit/classroom/room/components/room-types';

export interface RoomController {
  snap: RoomSnapshot;
  /** Soft problems (mic denied, share failed): the call goes on. */
  notes: string[];
  /** The join itself failed, after its automatic retry. */
  failure: string | null;
  toggleMic: () => void;
  toggleCamera: () => void;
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
  status: () => RoomStatus;
  /** Connected; the mic and camera that could not start. */
  onJoined: (fails: MediaFailure[]) => void;
  /** At most once per attempt. */
  onFault: (fault: JoinFault) => void;
}

export interface ConnectionInput {
  join: RoomJoinResult;
  make: () => RoomClient;
  /** The device check's choice; none: the client's default, both on. */
  media: MediaChoice | undefined;
  /** Hooks a new client up to the room's listeners; returns the unhook. */
  wire: (client: RoomClient) => () => void;
}

export interface RoomConnection {
  client: RefObject<RoomClient | null>;
  snap: RoomSnapshot;
  notes: string[];
  setNotes: Dispatch<SetStateAction<string[]>>;
  failure: string | null;
}

export interface AudioUnlock {
  /** The browser refused to play the room's sound (snapshot canPlayAudio false). */
  blocked: boolean;
  client: RefObject<RoomClient | null>;
  join: Pick<RoomJoinResult, 'room' | 'token' | 'role'>;
  setNotes: Dispatch<SetStateAction<string[]>>;
}

/** What brought the page back: the tab shows again, or the network returned. */
export type PageBack = 'visible' | 'online';
