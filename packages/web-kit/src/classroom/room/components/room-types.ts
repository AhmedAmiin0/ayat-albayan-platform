import type { JoinRole } from '@ab/schedule';
import type {
  DataPacketIn,
  DataSendOptions,
  ModeratedEvent,
  RoomPresence,
  RoomSender,
} from './room-wire.types';

export type { DataPacketIn, DataSendOptions, ModeratedEvent, RoomPresence, RoomSender };

// What the room UI knows about a call: livekit-client stays behind RoomClient, so tests inject a
// fake one.

/** `closed`: the room was ended for everyone, or by the server's closer. */
export type RoomStatus =
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'ended'
  | 'closed'
  | 'duplicate'
  | 'removed';

/** One square of the grid: a person's camera, or a screen they share. */
export interface TileView {
  /** Stable key: the identity, or `<identity>:screen`. */
  key: string;
  /** The LiveKit identity (the remove call's `:identity`). */
  identity: string;
  name: string;
  /** From the token metadata; null when absent or malformed. */
  role: JoinRole | null;
  isLocal: boolean;
  kind: 'camera' | 'screen';
  speaking: boolean;
  micOn: boolean;
  hasVideo: boolean;
  /** Changes when the underlying video track changes, so the <video> re-attaches. */
  videoRev: string;
  /** One's own front camera shows as in a mirror; the back one would show a page reversed. */
  mirrored: boolean;
  /** A screen tile that carries someone's shared whiteboard, not their screen. */
  isBoard: boolean;
  /** Their token, or a staff grant, lets them publish a screen share. */
  shareAllowed: boolean;
}

export interface RoomSnapshot {
  status: RoomStatus;
  /** The server answered the join (livekit SignalConnected); media may still be connecting. */
  signalled: boolean;
  tiles: TileView[];
  canPlayAudio: boolean;
  micOn: boolean;
  camOn: boolean;
  shareOn: boolean;
  /** The local whiteboard is published as the screen-share track. */
  boardShareOn: boolean;
  /** LiveKit egress is recording the room. */
  isRecording: boolean;
  /** Staff always; a guest after a grant. */
  shareAllowed: boolean;
  /** One's own microphone or camera was asked for and the browser has not answered yet. */
  opening: boolean;
  /** One's own camera can turn from the front to the back (a phone with both), or is turning. */
  camTurn: CamTurn;
}

export type CamTurn = 'none' | 'ready' | 'busy';

export type MediaDevice = 'mic' | 'cam';

/** What the device check chose: which of mic / camera start on joining, and on which device. */
export interface MediaChoice {
  mic: boolean;
  cam: boolean;
  micId?: string | undefined;
  camId?: string | undefined;
}

/** No device check (staff): both start, on the browser's default devices. */
export const BOTH_ON: MediaChoice = { mic: true, cam: true };
export interface MediaFailure {
  device: MediaDevice;
  error: unknown;
}

export interface RoomClient {
  /**
   * Joins, then opens the microphone and camera of `media`, the device check's choice (default both
   * on). One that does not open is told by `onFailed`; the call still works.
   */
  connect(url: string, token: string, media?: MediaChoice): Promise<void>;
  /** Runs `job` once the engine's SDK is here, never if it does not load; absent: it is here. */
  whenOpen?(job: () => void): void;
  disconnect(): void;
  snapshot(): RoomSnapshot;
  subscribe(listener: (snap: RoomSnapshot) => void): () => void;
  setMic(on: boolean): Promise<void>;
  setCamera(on: boolean): Promise<void>;
  /** From the front camera to the back one, or back again. */
  turnCamera(): Promise<void>;
  setShare(on: boolean): Promise<void>;
  startAudio(): Promise<void>;
  /** Shows the tile's video in `el`; the returned function detaches it. */
  attachVideo(tileKey: string, el: HTMLVideoElement): () => void;
  /** Reliable data to everyone (or only `to`) on `topic`. */
  sendData(bytes: Uint8Array, opts: DataSendOptions): Promise<void>;
  /** Every data packet from another participant; returns the unsubscribe. */
  onData(listener: (packet: DataPacketIn) => void): () => void;
  /** Publishes a canvas track as the screen share (the whiteboard); null stops it. */
  setBoardTrack(track: MediaStreamTrack | null): Promise<void>;
  /** A staff member muted my mic or camera; returns the unsubscribe. */
  onModerated(listener: (e: ModeratedEvent) => void): () => void;
  /** A device the join asked for did not open, told at once; returns the unsubscribe. */
  onFailed(listener: (failure: MediaFailure) => void): () => void;
  /** My mic or camera stopped by itself and did not open again; returns the unsubscribe. */
  onLost(listener: (loss: MediaFailure) => void): () => void;
  /** The other participants now. */
  participants(): RoomSender[];
  /** Each participant who connects or disconnects from now on; returns the unsubscribe. */
  onPresence(listener: (e: RoomPresence) => void): () => void;
}

export const EMPTY_SNAPSHOT: RoomSnapshot = {
  status: 'connecting',
  signalled: false,
  tiles: [],
  canPlayAudio: true,
  micOn: false,
  camOn: false,
  shareOn: false,
  boardShareOn: false,
  isRecording: false,
  shareAllowed: false,
  opening: false,
  camTurn: 'none',
};
