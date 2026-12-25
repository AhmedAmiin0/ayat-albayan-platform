import type {
  AgoraJoin,
  AgoraPerson,
  AgoraScreenGrant,
  AgoraScreenKind,
  JoinRole,
} from '@ab/schedule';

/** The part of a join that an Agora room needs. */
export interface AgoraSeat {
  /** Agora's channel name. */
  room: string;
  role: JoinRole;
  agora: AgoraJoin;
}

/** The seat's own routes (docs/82 §2), its pass filled in. */
export interface SeatApi {
  people: () => Promise<readonly AgoraPerson[]>;
  token: () => Promise<string>;
  screen: (kind: AgoraScreenKind) => Promise<AgoraScreenGrant>;
}

export interface RenewalOptions {
  token: () => Promise<string>;
  /** The api gives this seat no more tokens. */
  refused: (error: unknown) => void;
}
