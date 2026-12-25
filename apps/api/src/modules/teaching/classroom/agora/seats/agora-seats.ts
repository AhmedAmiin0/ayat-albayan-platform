import { Injectable } from '@nestjs/common';
import type { Seat, SeatRequest, SeatTaken } from './agora-seats.types';

const notBuilt = (): Promise<never> => Promise.reject(new Error('agora seats: not built yet'));

/** Who holds which number in a room on Agora: names, roles and rights live here (docs/81 §2). */
@Injectable()
export class AgoraSeats {
  /** 503 classroom_not_configured without the AGORA_* keys. */
  take(_input: SeatRequest, _now: Date): Promise<SeatTaken> {
    return notBuilt();
  }

  /** The seat of an identity, a removed one too (`removed_at`). */
  seatOf(_room: string, _identity: string): Promise<Seat | null> {
    return notBuilt();
  }

  allowShare(_seat: Seat, _allow: boolean): Promise<void> {
    return notBuilt();
  }

  remove(_room: string, _identity: string): Promise<void> {
    return notBuilt();
  }

  peopleIn(_room: string): Promise<Seat[]> {
    return notBuilt();
  }
}
