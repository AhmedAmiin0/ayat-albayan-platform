import type { AgoraScreenKind } from '@ab/schedule';
import type { IAgoraRTCClient, ILocalVideoTrack } from 'agora-rtc-sdk-ng/esm';
import type { AgoraSeat, SeatApi } from '@ab/web-kit/classroom/room/agora/seat';

export interface ShareOptions {
  seat: AgoraSeat;
  /** The `screen` route: asked for each share, so that the api knows its kind. */
  grant: SeatApi['screen'];
  /** The api gives this seat no more tokens. */
  refused: (error: unknown) => void;
  changed: () => void;
}

/** My screen or my whiteboard, shown by a second client: Agora sends one picture per client. */
export interface Share {
  shown: () => { kind: AgoraScreenKind; video: MediaStreamTrack } | null;
  setScreen: (on: boolean) => Promise<void>;
  /** The whiteboard's canvas; null stops it. */
  setBoard: (canvas: MediaStreamTrack | null) => Promise<void>;
  /** Whichever runs: staff took the right back. */
  stop: () => Promise<void>;
  /** The room is left. */
  close: () => void;
  /** Whether a uid of the channel is this page's second client. */
  isMine: (uid: number) => boolean;
}

export interface ScreenClientOptions extends Pick<ShareOptions, 'seat' | 'grant' | 'refused'> {
  kind: AgoraScreenKind;
  track: ILocalVideoTrack;
  /** The uid the api gave this client, before the room can see it. */
  named: (uid: number) => void;
  /** Agora dropped it: staff stopped the share, or the network is gone. */
  dropped: () => void;
}

export interface Showing {
  kind: AgoraScreenKind;
  track: ILocalVideoTrack;
  client: IAgoraRTCClient;
}

export interface StageOptions {
  open: (
    kind: AgoraScreenKind,
    track: ILocalVideoTrack,
    dropped: () => void,
  ) => Promise<IAgoraRTCClient>;
  changed: () => void;
}

export interface ShareStage {
  now: () => Showing | null;
  show: (kind: AgoraScreenKind, track: ILocalVideoTrack) => Promise<void>;
  stopIf: (isIt: (now: Showing) => boolean) => Promise<void>;
  /** Shows nothing any more. */
  close: () => void;
}
