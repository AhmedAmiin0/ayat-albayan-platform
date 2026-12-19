import type { JoinRole } from '@ab/schedule';
import type { RoomClient, RoomSnapshot } from '../model/room-types';
import type { ShareOffer } from './model/share.types';

/** What the app that opened the room says about sharing the phone's screen. */
export interface ScreenShareOptions {
  /** settings.classroom_phone_share_enabled: off hides the screen share on phones. */
  enabled: boolean;
}

export type ShareGrant = (input: { identity: string; allow: boolean }) => Promise<void>;

export interface ScreenShareInput {
  client: Pick<RoomClient, 'setScreenShare' | 'sendData' | 'onData'>;
  snap: Pick<RoomSnapshot, 'status' | 'tiles' | 'shareOn' | 'shareAllowed'>;
  join: { role: JoinRole | null; meet: boolean };
  options: ScreenShareOptions;
  /** The staff app's grant for a lesson; null where this viewer grants nothing. */
  grant: ShareGrant | null;
}

export interface Person {
  identity: string;
  name: string;
}

/** One's own screen: the button's action and its words. */
export interface OwnShare {
  offer: ShareOffer;
  /** The family app: its own screens show black in a share (capture-guard). */
  family: boolean;
  failed: boolean;
  /** The teacher's answer to one's request, until dismissed. */
  notice: string | null;
  start: () => void;
  stop: () => void;
  request: () => void;
  dismiss: () => void;
}

/** The teacher's side: requests to answer, and family members to stop. */
export interface ShareGrants {
  asks: readonly Person[];
  sharers: readonly Person[];
  error: string | null;
  allow: (identity: string) => void;
  notNow: (identity: string) => void;
  revoke: (identity: string) => void;
}

export interface RoomScreenShare {
  own: OwnShare;
  grants: ShareGrants;
}
