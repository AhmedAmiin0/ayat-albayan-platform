import type { AgoraScreenKind } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import {
  AGORA_CONFIG,
  agoraConfigOf,
  type AgoraConfigSource,
} from '@/modules/teaching/classroom/agora/agora.config';
import { mintSeatToken, signPass } from '@/modules/teaching/classroom/agora/token';
import { notConfigured } from '@/modules/teaching/classroom/join/join-gate';
import { AgoraSeatsRepo } from './agora-seats.repo';
import type { Seat, SeatEvent, SeatPlace, SeatRequest, SeatTaken } from './agora-seats.types';
import { newScreenNumber, newSeatNumbers } from './seat-numbers';

/** agora_seats.name; a longer one is cut, never a reason to refuse a join. */
const NAME_MAX = 200;

/** Draws again once: with 2^31 numbers, a second clash means that something else is wrong. */
async function placed<T>(draw: () => T, write: (drawn: T) => Promise<boolean>): Promise<T> {
  const first = draw();
  if (await write(first)) return first;
  const second = draw();
  if (await write(second)) return second;
  throw new Error('agora seats: no free number');
}

/** Who holds which number in a room on Agora: names, roles and rights live here (docs/82 §2). */
@Injectable()
export class AgoraSeats {
  constructor(
    @Inject(AGORA_CONFIG) private readonly source: AgoraConfigSource,
    @Inject(AgoraSeatsRepo) private readonly repo: Pick<AgoraSeatsRepo, keyof AgoraSeatsRepo>,
  ) {}

  /** 503 classroom_not_configured without the AGORA_* keys. */
  async take(input: SeatRequest, now: Date): Promise<SeatTaken> {
    const config = agoraConfigOf(this.source);
    if (!config) throw notConfigured();
    const { room, role, identity, ttlSeconds } = input;
    const name = input.name.slice(0, NAME_MAX);
    const person = { room, role, identity, name, admitted_at: now.toISOString() };
    const { uid } = await placed(newSeatNumbers, (n) => this.repo.insert({ ...person, ...n }));
    const pass = signPass(config, { room, uid }, now);
    const token = mintSeatToken(config, { room, uid, role, ttlSeconds }, now);
    return { agora: { app_id: config.appId, uid, identity, pass }, token };
  }

  /** The seat of a number, a removed one too; null for a screen's number. */
  byUid(uid: number): Promise<Seat | null> {
    return this.repo.byUid(uid);
  }

  /** The seat of an identity, a removed one too (`removed_at`). */
  seatOf(room: string, identity: string): Promise<Seat | null> {
    return this.repo.byIdentity(room, identity);
  }

  /**
   * A stop also gives the seat a new screen number: the caller bans the one in `seat`, and that
   * ban outlives the stop, so it would refuse the screen when it is allowed again.
   */
  async allowShare(seat: Seat, allow: boolean): Promise<void> {
    await (allow ? this.repo.change(seat.uid, { share_allowed: true }) : this.stopShare(seat));
  }

  private stopShare({ uid, screen_uid: old, retired_screens }: Seat): Promise<number> {
    const retired = { retired_screens: [...retired_screens, old] };
    const stopped = { share_allowed: false, screen_kind: null, ...retired };
    return placed(
      () => newScreenNumber(uid),
      (screen_uid) => this.repo.change(uid, { ...stopped, screen_uid }),
    );
  }

  /** What the seat's second number is about to send; the others in the room read it. */
  async showScreen(seat: Seat, kind: AgoraScreenKind): Promise<void> {
    await this.repo.change(seat.uid, { screen_kind: kind });
  }

  /** The screens that Agora has yet to put out: a later stop, or a removal, asks for them again. */
  async toBan(uid: number, screens: readonly number[]): Promise<void> {
    await this.repo.change(uid, { retired_screens: [...screens] });
  }

  /**
   * Their passes open nothing any more; the caller still puts their numbers out (AgoraApi). Answers
   * the seats these identities took.
   */
  remove(room: string, identities: readonly string[]): Promise<Seat[]> {
    return this.repo.remove(room, identities);
  }

  /** Agora times events in whole seconds: who reconnects leaves and joins in the same one. */
  placeOf(event: SeatEvent): Promise<SeatPlace> {
    return this.repo.placeOf(event);
  }

  peopleIn(room: string): Promise<Seat[]> {
    return this.repo.inRoom(room);
  }
}
