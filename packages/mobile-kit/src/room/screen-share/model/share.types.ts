import type { JoinRole } from '@ab/schedule';
import type { RoomSender } from '../../model/room-data.types';
import type { ShareRequestMessage } from './share-request.schemas';

/** What the share button does for this viewer now; null hides it. */
export type ShareOffer = 'share' | 'stop' | 'request' | 'pending' | null;

/** A family member's own screen request. */
export type MineAsk = 'idle' | 'pending' | 'denied';

export interface OfferInput {
  /** settings.classroom_phone_share_enabled, in our own classroom. */
  enabled: boolean;
  /** This phone can share a screen (Android; iOS needs a broadcast extension). */
  here: boolean;
  role: JoinRole | null;
  on: boolean;
  allowed: boolean;
  mine: MineAsk;
}

export interface AskState {
  /** Staff side: identities waiting for an answer, oldest first. */
  pending: readonly string[];
  mine: MineAsk;
}

export type AskInput =
  | { kind: 'message'; msg: ShareRequestMessage; from: RoomSender; me: string }
  | { kind: 'asked' }
  | { kind: 'granted' }
  | { kind: 'dismissed' }
  | { kind: 'settled'; identity: string }
  | { kind: 'reset' };
