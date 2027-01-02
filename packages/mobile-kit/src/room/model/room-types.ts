import type { JoinRole } from '@ab/schedule';
import type { ComponentType } from 'react';
import type { DeviceMemory } from './device-memory.types';
import type { JoinTurns, MediaAnswer, MicProblem, MicTurn } from './mic';
import type { RoomData } from './room-data.types';
import type { PreviewAnswer, RoomAudio, ScreenAwake } from './room-ports.types';

/**
 * The LiveKit connection as the room screen sees it (the client maps LiveKit's events to these).
 */
export type RoomStatus =
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'ended'
  | 'dropped'
  | 'removed'
  | 'duplicate';

/** One tile of the grid: a participant's camera, or a shared screen (viewing only). */
export interface RoomTile {
  key: string;
  /** The LiveKit identity (`<role>-<hex>`) the host's mute and remove name. */
  identity: string;
  /** From the token's metadata; null when absent or malformed. */
  role: JoinRole | null;
  name: string;
  local: boolean;
  screen: boolean;
  micOn: boolean;
  camOn: boolean;
  speaking: boolean;
  /** What the platform's Video draws (a LiveKit track reference); null = the name card. */
  video: unknown;
  /** Width over height of that picture as it is drawn; null while it is not known. */
  ratio: number | null;
}

export interface RoomSnapshot {
  status: RoomStatus;
  tiles: readonly RoomTile[];
  micOn: boolean;
  camOn: boolean;
  /** One's own camera is the front one, drawn as in a mirror. */
  front: boolean;
  /** LiveKit reconnected and could not bring one's own camera back: it is off, unasked. */
  camLost: boolean;
  /** LiveKit egress is recording the room. */
  recording: boolean;
  /** One's own screen is being shared. */
  shareOn: boolean;
  /** One's token or a staff grant lets one share a screen (docs/78 Part 3). */
  shareAllowed: boolean;
}

export const EMPTY_SNAPSHOT: RoomSnapshot = {
  status: 'connecting',
  tiles: [],
  micOn: false,
  camOn: false,
  front: true,
  camLost: false,
  recording: false,
  shareOn: false,
  shareAllowed: false,
};

/** What joining needs: the answer of the same join endpoint the web room uses. */
export interface RoomCredentials {
  url: string;
  token: string;
  /** One's role in this room (the join answer): the host controls are the teacher's / admin's. */
  role: JoinRole | null;
  /** false on a trial lesson: no chat between the family and the teacher yet. */
  chat: boolean;
  /** The lesson is held on Google Meet: no shared mushaf page (absent: our own classroom). */
  meet?: boolean | undefined;
  /** The lesson's teacher or an admin: when «End for everyone» opens (the server's instant). */
  endOpensAt?: string | undefined;
}

export interface MediaWish {
  mic: boolean;
  cam: boolean;
}

export interface RoomClient extends RoomData {
  /**
   * Connects, then turns on what `media` asks for; a refused device stays off (never a failed
   * join). Resolves to how each one went.
   */
  connect: (join: RoomCredentials, media: MediaWish) => Promise<JoinTurns>;
  disconnect: () => void;
  /** The screen is gone: disconnects, and a pending or later connect rejects (no room left). */
  close: () => void;
  snapshot: () => RoomSnapshot;
  subscribe: (listener: () => void) => () => void;
  setMic: (on: boolean) => Promise<MicTurn>;
  /** How it went; `refused` = the phone's permission said no. */
  setCamera: (on: boolean) => Promise<MicTurn>;
  /** One's screen on or off; resolves false when the phone refused (the system dialog). */
  setScreenShare: (on: boolean) => Promise<boolean>;
  /** Front ↔ back, or back to the side before; `failed` = neither opened, so it shows nothing. */
  switchCamera: () => Promise<MicTurn>;
  /** A camera that is on, opened again on its side; `failed` = it is on but shows nothing. */
  reviveCamera: () => Promise<MicTurn>;
  /** The question of this room that the phone has out, to share the screen; null when none is. */
  asking: () => Promise<unknown> | null;
}

export interface CamMicAnswer {
  mic: MediaAnswer;
  cam: MediaAnswer;
}

/** Everything native the room screen uses; tests inject a fake one. */
export interface RoomPlatform {
  createClient: () => RoomClient;
  /** `contain` for a shared screen (never cropped), `cover` for a camera. */
  Video: ComponentType<{ video: unknown; mirror: boolean; fit: 'cover' | 'contain' }>;
  PreviewVideo: ComponentType<{ streamUrl: string }>;
  openPreview: () => Promise<PreviewAnswer>;
  media: {
    /** Whether a check can say no: iOS answers granted to each one. */
    tellsRefusal: boolean;
    check: () => Promise<CamMicAnswer>;
    ask: () => Promise<CamMicAnswer>;
    askMic: () => Promise<MediaAnswer>;
    askCam: () => Promise<MediaAnswer>;
  };
  /** Tells the app's error report why a microphone stayed off: the reason alone, no person. */
  reportMicOff: (problem: MicProblem) => void;
  /** The same for a camera that was asked for. */
  reportCamOff: (problem: MicProblem) => void;
  audio: RoomAudio;
  devices: DeviceMemory;
  screen: ScreenAwake;
}
