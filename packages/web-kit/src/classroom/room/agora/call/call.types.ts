import type {
  IAgoraRTCClient,
  ICameraVideoTrack,
  IMicrophoneAudioTrack,
} from 'agora-rtc-sdk-ng/esm';
import type {
  DataPacketIn,
  MediaChoice,
  ModeratedEvent,
  RoomPresence,
} from '@ab/web-kit/classroom/room/components/room-types';
import type { Control } from '@ab/web-kit/classroom/room/agora/control';
import type { Life } from '@ab/web-kit/classroom/room/agora/life';
import type { LocalMedia, Sound } from '@ab/web-kit/classroom/room/agora/media';
import type { Directory } from '@ab/web-kit/classroom/room/agora/people';
import type { Roster } from '@ab/web-kit/classroom/room/agora/people/roster';
import type { AgoraSeat, SeatApi } from '@ab/web-kit/classroom/room/agora/seat';
import type { Share } from '@ab/web-kit/classroom/room/agora/share';
import type { Wire } from '@ab/web-kit/classroom/room/agora/wire';

export interface CallOptions {
  seat: AgoraSeat;
  api: SeatApi;
  /** Something the page shows is new. */
  changed: () => void;
}

/** What the call tells the page besides its snapshot. */
export interface CallEvents {
  data: (packet: DataPacketIn) => void;
  presence: (event: RoomPresence) => void;
  moderated: (event: ModeratedEvent) => void;
}

/** One seat in one channel: its client and everything that listens to it. */
export interface Call {
  client: IAgoraRTCClient;
  life: Life;
  directory: Directory;
  roster: Roster;
  wire: Wire;
  control: Control;
  media: LocalMedia<IMicrophoneAudioTrack, ICameraVideoTrack>;
  share: Share;
  sound: Sound;
  speaks: (uid: number) => boolean;
}

export interface PeopleOptions extends CallOptions {
  client: IAgoraRTCClient;
  life: Life;
  presence: (event: RoomPresence) => void;
}

export interface CallPeople {
  directory: Directory;
  roster: Roster;
  share: Share;
  /** Whether a uid is this page's own second client. */
  isMine: (uid: number) => boolean;
}

export interface JoinOptions {
  seat: AgoraSeat;
  /** The join's Agora token. */
  token: string;
  media: MediaChoice;
}
