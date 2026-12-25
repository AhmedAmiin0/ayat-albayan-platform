import type { TablesInsert, TablesUpdate } from '@ab/db';
import type { AgoraJoin, JoinRole } from '@ab/schedule';
import type { z } from 'zod';
import type { seatSchema } from './agora-seats.schemas';

export type Seat = z.infer<typeof seatSchema>;

export type SeatNumbers = Pick<Seat, 'uid' | 'screen_uid'>;

export type NewSeat = SeatNumbers &
  Pick<TablesInsert<'agora_seats'>, 'room' | 'identity' | 'name' | 'role' | 'admitted_at'>;

export type SeatChange = Pick<
  TablesUpdate<'agora_seats'>,
  'share_allowed' | 'screen_kind' | 'screen_uid'
>;

export interface SeatRequest {
  room: string;
  role: JoinRole;
  /** Shown to the others in the room. */
  name: string;
  /** `<role>-<12 hex>` (newIdentity), as on LiveKit. */
  identity: string;
  /** The token's life; the caller caps a guest's (ttlOf), and absent is the staff default. */
  ttlSeconds?: number;
}

/** What a join answers with when its room is on Agora: `token` is Agora's, and `url` is ''. */
export interface SeatTaken {
  agora: AgoraJoin;
  token: string;
}
