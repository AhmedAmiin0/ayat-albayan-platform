import { Inject, Injectable } from '@nestjs/common';
import { forbidden } from '@/common/http/errors';
import {
  AGORA_CONFIG,
  agoraConfigOf,
  type AgoraConfigSource,
} from '@/modules/teaching/classroom/agora/agora.config';
import { AgoraSeats } from '@/modules/teaching/classroom/agora/seats';
import { verifyPass } from '@/modules/teaching/classroom/agora/token';
import type { Proven, Welcome } from './agora-room.types';
import { passInvalid } from './pass-invalid';
import { SeatRoom } from './seat-room';

/** The door of the seat routes: the pass is the whole credential (docs/81 §2). */
@Injectable()
export class SeatGate {
  constructor(
    @Inject(AGORA_CONFIG) private readonly source: AgoraConfigSource,
    @Inject(AgoraSeats) private readonly seats: Pick<AgoraSeats, 'byUid'>,
    @Inject(SeatRoom) private readonly room: Pick<SeatRoom, 'assertWelcome'>,
  ) {}

  /** 401 pass_invalid; reads nothing, so a made-up pass costs no query. */
  proven(pass: string, now: Date): Proven {
    const keys = agoraConfigOf(this.source);
    const proof = keys && verifyPass(keys, pass, now);
    if (!proof) throw passInvalid();
    return { proof, keys };
  }

  /** 401 pass_invalid, 403 removed_from_room, 410 once the room is over, 409 room_moved. */
  async welcome({ proof, keys }: Proven, now: Date): Promise<Welcome> {
    const seat = await this.seats.byUid(proof.uid);
    if (seat?.room !== proof.room) throw passInvalid();
    if (seat.removed_at !== null) throw forbidden('removed_from_room');
    await this.room.assertWelcome(seat, now);
    return { seat, keys };
  }
}
