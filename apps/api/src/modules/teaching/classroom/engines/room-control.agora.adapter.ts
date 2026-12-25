import { Inject, Injectable } from '@nestjs/common';
import { notFound } from '@/common/http/errors';
import { AgoraApi, AgoraSeats, type Seat } from '@/modules/teaching/classroom/agora';
import { TOKEN_TTL_S } from '@/modules/teaching/classroom/livekit/livekit-token';
import { isEmpty } from '@/modules/teaching/classroom/livekit/servers';
import { AgoraList } from './agora-list';
import { onPerson } from './room-control.errors';
import type {
  LiveRoom,
  MutePerson,
  RoomControl,
  RoomPerson,
  ShareRight,
} from './room-control.port';

/** Long enough to put them out; more would also refuse a lesson that is opened again. */
const BRIEFLY_S = 10;

/** Every screen this seat was ever given: a token of any of them may still be good. */
const screensOf = ({ screen_uid, retired_screens }: Seat): number[] => [
  screen_uid,
  ...retired_screens,
];

/** Rooms on Agora: rights live on our seats, and a ban is its only way to put someone out. */
@Injectable()
export class AgoraRoomControl implements RoomControl {
  constructor(
    @Inject(AgoraSeats) private readonly seats: Pick<
      AgoraSeats,
      'seatOf' | 'allowShare' | 'remove'
    >,
    @Inject(AgoraApi)
    private readonly api: Pick<AgoraApi, 'configured' | 'banUids' | 'closeChannel' | 'inside'>,
    @Inject(AgoraList) private readonly rooms: Pick<AgoraList, 'open'>,
  ) {}

  get configured(): boolean {
    return this.api.configured;
  }

  /** The ban outlives every token of theirs; coming back is a new seat with new numbers. */
  async remove({ room, identity }: RoomPerson): Promise<void> {
    const seat = await this.seats.seatOf(room, identity);
    if (!seat) return;
    await this.seats.remove(room, identity);
    await onPerson(this.api.banUids(room, [seat.uid, ...screensOf(seat)], TOKEN_TTL_S));
  }

  revokeAndRemove(person: RoomPerson): Promise<void> {
    return this.remove(person);
  }

  /** Agora cannot mute: the muter's page tells the target's (docs/81 §3). */
  async mute(person: MutePerson): Promise<void> {
    await this.seated(person);
  }

  /** A stop gives the seat a new screen number, so the ban is on those it had. */
  async setScreenShare({ allow, ...person }: ShareRight): Promise<void> {
    const seat = await this.seated(person);
    await this.seats.allowShare(seat, allow);
    if (!allow) await onPerson(this.api.banUids(person.room, screensOf(seat), TOKEN_TTL_S));
  }

  async close(room: string): Promise<boolean> {
    await this.api.closeChannel(room, BRIEFLY_S);
    return true;
  }

  /** A leave Agora never told us of would keep a room open here, so Agora is asked too. */
  async list(): Promise<LiveRoom[]> {
    const open = await this.rooms.open(new Date());
    const asked = open.map(async (room) => ({ room, inside: await this.api.inside(room.name) }));
    const answers = await Promise.all(asked);
    return answers.filter(({ inside }) => !isEmpty(inside)).map(({ room }) => room);
  }

  private async seated({ room, identity }: RoomPerson): Promise<Seat> {
    const seat = await this.seats.seatOf(room, identity);
    if (seat?.removed_at !== null) throw notFound('participant_not_found');
    return seat;
  }
}
