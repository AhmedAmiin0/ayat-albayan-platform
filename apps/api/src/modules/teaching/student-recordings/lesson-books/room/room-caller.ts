import { Inject, Injectable } from '@nestjs/common';
import {
  AGORA_CONFIG,
  agoraConfigOf,
  type AgoraConfigSource,
  AgoraSeats,
  CLASSROOM_CLOUD_CONFIG,
  CLASSROOM_CONFIG,
  classroomConfigOf,
  type ClassroomConfigSource,
  notConfigured,
  verifyPass,
} from '@/modules/teaching/classroom';
import { joinOfToken } from './room-token';
import type { InRoom } from './room.types';

interface HeldSeat extends InRoom {
  removed_at: string | null;
}

/** null once they were removed. */
const holderOf = (seat: HeldSeat | null, room: string): InRoom | null =>
  seat?.room === room && seat.removed_at === null ? { room, identity: seat.identity } : null;

/** Who holds a room's credential, on whichever server the room is (docs/80, docs/81). */
@Injectable()
export class RoomCaller {
  constructor(
    @Inject(CLASSROOM_CONFIG) private readonly own: ClassroomConfigSource,
    @Inject(CLASSROOM_CLOUD_CONFIG) private readonly cloud: ClassroomConfigSource,
    @Inject(AGORA_CONFIG) private readonly agora: AgoraConfigSource,
    @Inject(AgoraSeats) private readonly seats: Pick<AgoraSeats, 'byUid'>,
  ) {}

  /** LiveKit's join token or the pass of a seat on Agora; null = neither. 503 without LIVEKIT_*. */
  async of(credential: string, now: Date): Promise<InRoom | null> {
    return this.ofToken(credential, now) ?? (await this.ofPass(credential, now));
  }

  private ofToken(token: string, now: Date): InRoom | null {
    const own = classroomConfigOf(this.own);
    if (!own) throw notConfigured();
    const cloud = classroomConfigOf(this.cloud);
    return joinOfToken(own, token, now) ?? (cloud && joinOfToken(cloud, token, now));
  }

  /** A pass names a number only: its seat says whose it is. */
  private async ofPass(pass: string, now: Date): Promise<InRoom | null> {
    const keys = agoraConfigOf(this.agora);
    const proof = keys && verifyPass(keys, pass, now);
    return proof ? holderOf(await this.seats.byUid(proof.uid), proof.room) : null;
  }
}
