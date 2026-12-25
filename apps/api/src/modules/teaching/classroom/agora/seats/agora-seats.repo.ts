import type { PostgrestError } from '@supabase/supabase-js';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { done, isUniqueViolation, maybe, pgError, rows } from '@/common/db/errors';
import { seatSchema } from './agora-seats.schemas';
import type { NewSeat, Seat, SeatChange } from './agora-seats.types';

const COLUMNS =
  'uid, screen_uid, room, identity, name, role, share_allowed, screen_kind, removed_at';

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

  /** Stamped once: a second removal keeps the first time. */
  async remove(room: string, identity: string): Promise<void> {
    const removed = { removed_at: new Date().toISOString() };
    const seat = this.db.from('agora_seats').update(removed).eq('room', room);
    done(await seat.eq('identity', identity).is('removed_at', null));
  }
}
