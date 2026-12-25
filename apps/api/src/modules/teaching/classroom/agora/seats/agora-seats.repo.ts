import type { PostgrestError } from '@supabase/supabase-js';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { done, isUniqueViolation, maybe, pgError, rows } from '@/common/db/errors';
import { seatPlaceSchema, seatSchema } from './agora-seats.schemas';
import type { NewSeat, Seat, SeatChange, SeatEvent, SeatPlace } from './agora-seats.types';

const COLUMNS =
  'uid, screen_uid, retired_screens, room, identity, name, role, share_allowed, screen_kind, ' +
  'removed_at';

/** Every rejoin is a new seat, so a long meeting has more seats than people. */
const ROOM_SEATS = 300;

/** Were the numbers free? Any other failure throws. */
function free(error: PostgrestError | null): boolean {
  if (error !== null && !isUniqueViolation(error)) throw pgError(error);
  return error === null;
}

/** agora_seats (migration 20261229000710): service role only. */
@Injectable()
export class AgoraSeatsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** false: one of its numbers is another seat's. */
  async insert(seat: NewSeat): Promise<boolean> {
    const { error } = await this.db.from('agora_seats').insert(seat);
    return free(error);
  }

  /** false: the new screen number is another seat's, and nothing was written. */
  async change(uid: number, change: SeatChange): Promise<boolean> {
    const { error } = await this.db.from('agora_seats').update(change).eq('uid', uid);
    return free(error);
  }

  async byUid(uid: number): Promise<Seat | null> {
    const found = this.db.from('agora_seats').select(COLUMNS).eq('uid', uid);
    return seatSchema.nullable().parse(maybe(await found.maybeSingle()));
  }

  async byIdentity(room: string, identity: string): Promise<Seat | null> {
    const inRoom = this.db.from('agora_seats').select(COLUMNS).eq('room', room);
    const found = await inRoom.eq('identity', identity).limit(1).maybeSingle();
    return seatSchema.nullable().parse(maybe(found));
  }

  /** The newest seats that were not removed, whether their person is inside now or not. */
  async inRoom(room: string): Promise<Seat[]> {
    const seats = this.db
      .from('agora_seats')
      .select(COLUMNS)
      .eq('room', room)
      .is('removed_at', null)
      .order('admitted_at', { ascending: false })
      .limit(ROOM_SEATS);
    return seatSchema.array().parse(rows(await seats));
  }

  /** Where an event stands among those of its seat; a number that is no seat keeps its time. */
  async placeOf({ uid, seq, at }: SeatEvent): Promise<SeatPlace> {
    const args = { p_uid: uid, p_seq: seq, p_at: at };
    const found = maybe(await this.db.rpc('agora_event', args).maybeSingle());
    return seatPlaceSchema.nullable().parse(found) ?? { at, fresh: true };
  }

  /** Stamped once: a second removal keeps the first time. Answers the seats as they are now. */
  async remove(room: string, identities: readonly string[]): Promise<Seat[]> {
    const removed = { removed_at: new Date().toISOString() };
    const stamp = this.db.from('agora_seats').update(removed).eq('room', room);
    done(await stamp.in('identity', identities).is('removed_at', null));
    const seats = this.db.from('agora_seats').select(COLUMNS).eq('room', room);
    return seatSchema.array().parse(rows(await seats.in('identity', identities)));
  }
}
