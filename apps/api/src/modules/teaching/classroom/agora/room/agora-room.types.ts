import type { AgoraPass, AgoraScreenRequest } from '@ab/schedule';
import type { AgoraEnv } from '@/config/env/env.agora';
import type { Seat } from '@/modules/teaching/classroom/agora/seats';
import type { SeatProof } from '@/modules/teaching/classroom/agora/token';

/** A call of a seat route, with the caller's address for the rate limit. */
export type SeatCall = AgoraPass & { ip: string };
export type ScreenCall = AgoraScreenRequest & { ip: string };

/** What a good pass proves, and the keys that signed it. */
export interface Proven {
  proof: SeatProof;
  keys: AgoraEnv;
}

/** A seat that is still welcome, and the keys its next token is minted with. */
export interface Welcome {
  seat: Seat;
  keys: AgoraEnv;
}

/** How long a new token connects; absent is the staff default. */
export interface TokenLife {
  ttlSeconds?: number;
}

/** When the lesson or the meeting of a room is held. */
export interface HeldTimes {
  starts_at: string;
  ends_at: string;
}

export type SeatAsk = 'people' | 'token';
