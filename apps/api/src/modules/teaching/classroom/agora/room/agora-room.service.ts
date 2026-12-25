import {
  type AgoraPeople,
  agoraPeopleSchema,
  type AgoraScreenGrant,
  type AgoraToken,
} from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { forbidden } from '@/common/http/errors';
import { asResponse } from '@/common/http/returns';
import { AgoraSeats, type Seat } from '@/modules/teaching/classroom/agora/seats';
import { mintScreenToken, mintSeatToken } from '@/modules/teaching/classroom/agora/token';
import { grantsFor } from '@/modules/teaching/classroom/livekit/livekit-token';
import type { ScreenCall, SeatAsk, SeatCall, Welcome } from './agora-room.types';
import { SeatGate } from './seat-gate';
import { SeatLife } from './seat-life';
import { SeatLimit } from './seat-limit';

/** The one rights table of the room (grantsFor): no list of sources there means every source. */
function mayShare({ share_allowed, role, room }: Seat): boolean {
  const sources = grantsFor(role, room).canPublishSources;
  return share_allowed || sources === undefined || sources.includes('screen_share');
}

/** What a person inside a room on Agora asks for, with the pass of their join (docs/81 §2). */
@Injectable()
export class AgoraRoomService {
  constructor(
    @Inject(SeatGate) private readonly gate: SeatGate,
    @Inject(AgoraSeats) private readonly seats: Pick<AgoraSeats, 'peopleIn' | 'showScreen'>,
    @Inject(SeatLimit) private readonly limit: SeatLimit,
    @Inject(SeatLife) private readonly life: Pick<SeatLife, 'of'>,
  ) {}

  /** Names, roles and rights come from here: Agora vouches for a number only. */
  async people(call: SeatCall, now: Date): Promise<AgoraPeople> {
    const { seat } = await this.admit(call, 'people', now);
    const seats = await this.seats.peopleIn(seat.room);
    const people = seats.map((one) => ({ ...one, share_allowed: mayShare(one) }));
    return asResponse(agoraPeopleSchema, { people });
  }

  /** Agora cuts a person off when their token ends, so the client asks shortly before. Also 410. */
  async token(call: SeatCall, now: Date): Promise<AgoraToken> {
    const { seat, keys } = await this.admit(call, 'token', now);
    const { room, uid, role } = seat;
    const life = await this.life.of(seat, now);
    return { token: mintSeatToken(keys, { room, uid, role, ...life }, now) };
  }

  /** Also 403 share_not_allowed, and the 410 of a token. */
  async screen(call: ScreenCall, now: Date): Promise<AgoraScreenGrant> {
    const { seat, keys } = await this.admit(call, 'token', now);
    if (!mayShare(seat)) throw forbidden('share_not_allowed');
    const life = await this.life.of(seat, now);
    await this.seats.showScreen(seat, call.kind);
    const { room, screen_uid: uid, role } = seat;
    return { token: mintScreenToken(keys, { room, uid, role, ...life }, now), uid };
  }

  private async admit(call: SeatCall, ask: SeatAsk, now: Date): Promise<Welcome> {
    this.limit.assertCaller(call.ip, now);
    const proven = this.gate.proven(call.pass, now);
    this.limit.assertSeat(ask, proven.proof.uid, now);
    return this.gate.welcome(proven, now);
  }
}
