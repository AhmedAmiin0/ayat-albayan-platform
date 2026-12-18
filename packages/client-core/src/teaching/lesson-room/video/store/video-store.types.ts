import type { VideoMessage, VideoSource } from '@ab/shared/video';
import type { StoreApi } from 'zustand/vanilla';
import type { VideoSender, VideoState } from '../model';

export type VideoSink = (msg: VideoMessage) => void;

/** Where the local player really is, in seconds; the model's estimate when no player is up. */
export type VideoProbe = () => number;

/**
 * One room's video for one viewer. An action applies locally first (only what this viewer's role
 * may do) and then goes out through `onSend`; an action that changes nothing is not sent.
 */
export interface VideoStore {
  readonly me: VideoSender;
  readonly state: StoreApi<VideoState>;
  /** The local clock in ms (UI timing only: player positions, never a business decision). */
  readonly now: () => number;
  readonly open: (source: VideoSource) => void;
  readonly play: (pos: number) => void;
  readonly pause: (pos: number) => void;
  readonly seek: (pos: number) => void;
  readonly stop: () => void;
  readonly setStudentPerm: (on: boolean) => void;
  readonly receive: (msg: VideoMessage, from: VideoSender) => void;
  /** Someone left the room; when they opened the video, the leaders hold it now. */
  readonly forget: (identity: string) => void;
  /** Nobody answered this viewer's sync-request: its stage clears. */
  readonly clear: () => void;
  /** This viewer asked the room for its video: only then may a family seat answer it. */
  readonly asked: () => void;
  /** The wait for an answer is over: no later family answer is taken. */
  readonly settled: () => void;
  readonly onSend: (sink: VideoSink) => () => void;
  /** The player registers its real position; null when it goes away. */
  readonly setProbe: (probe: VideoProbe | null) => void;
  readonly position: () => number;
}

/** What one view reads and does (useRoomVideo). */
export interface RoomVideoView {
  source: VideoSource | null;
  playing: boolean;
  /** The position at the local clock reading `at`. */
  pos: number;
  at: number;
  studentPerm: boolean;
  /** Play, pause, seek and stop the video on the stage. */
  canControl: boolean;
  /** Open a video now (a leader, or an allowed student on an empty stage). */
  canOpen: boolean;
  open: VideoStore['open'];
  play: VideoStore['play'];
  pause: VideoStore['pause'];
  seek: VideoStore['seek'];
  stop: VideoStore['stop'];
  setStudentPerm: VideoStore['setStudentPerm'];
}

/** «Video by link»: who sees it, and its paste box. */
export interface VideoShare {
  shown: boolean;
  /** A video plays now: the entry changes it. */
  on: boolean;
  asking: boolean;
  ask: () => void;
  close: () => void;
  open: VideoStore['open'];
}
