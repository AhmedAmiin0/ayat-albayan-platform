import { Inject, Injectable, Logger } from '@nestjs/common';
import { notFound } from '@/common/http/errors';
import { AgoraApi, AgoraSeats, type BanMiss, type Seat } from '@/modules/teaching/classroom/agora';
import { TOKEN_TTL_S } from '@/modules/teaching/classroom/livekit/livekit-token';
import { isEmpty } from '@/modules/teaching/classroom/livekit/servers';
import { AgoraList } from './agora-list';
import { httpErrorOf } from './room-control.errors';
import type {
  LiveRoom,
  MutePerson,
  PersonInRoom,
  RoomControl,
  RoomPerson,
  ShareRight,
} from './room-control.port';

/** Long enough to put them out; more would also refuse a lesson that is opened again. */
const BRIEFLY_S = 10;

/** The screen of this seat, and those a stop took from it that Agora has yet to put out. */
const screensOf = ({ screen_uid, retired_screens }: Seat): number[] => [
  screen_uid,
  ...retired_screens,
];

/** Every number of these identities' seats, in the order of the identities. */
const numbersOf = (seats: readonly Seat[], identities: readonly string[]): number[] =>
  identities
    .flatMap((identity) => seats.filter((seat) => seat.identity === identity))
    .flatMap((seat) => [seat.uid, ...screensOf(seat)]);

/** Is anyone Agora should have put out still in? Throws why. */
function assertOut([missed]: readonly BanMiss[]): void {
  if (missed) throw httpErrorOf(missed.error);
}

/** Rooms on Agora: rights live on our seats, and a ban is its only way to put someone out. */
@Injectable()
export class AgoraRoomControl implements RoomControl {
  private readonly log = new Logger(AgoraRoomControl.name);

  constructor(
    @Inject(AgoraSeats) private readonly seats: Pick<
      AgoraSeats,
      'seatOf' | 'allowShare' | 'toBan' | 'remove'
    >,
    @Inject(AgoraApi)
    private readonly api: Pick<AgoraApi, 'configured' | 'banUids' | 'closeChannel' | 'inside'>,
    @Inject(AgoraList) private readonly rooms: Pick<AgoraList, 'open' | 'closed'>,
  ) {}

  get configured(): boolean {
    return this.api.configured;
  }

  remove({ room, identity }: RoomPerson): Promise<void> {
    return this.revokeAndRemove({ room, inside: [identity], left: [] });
  }

  /**
   * Every seat is dead before the first ban, so a refusal leaves no way to a new token. The bans
   * outlive every token of theirs; coming back is a new seat with new numbers. Only who is inside
   * is waited for: the rest keep out an old token that a page no longer uses.
   */
  async revokeAndRemove({ room, inside, left }: PersonInRoom): Promise<void> {
    const seats = await this.seats.remove(room, [...inside, ...left]);
    const missed = await this.ban(room, numbersOf(seats, inside));
    void this.banLater(room, numbersOf(seats, left));
    assertOut(missed);
  }

  /** Agora cannot mute: the muter's page tells the target's (docs/82 §3). */
  async mute(person: MutePerson): Promise<void> {
    await this.seated(person);
  }

  /** A stop gives the seat a new screen number, so the ban is on those it had. */
  async setScreenShare({ allow, ...person }: ShareRight): Promise<void> {
    const seat = await this.seated(person);
    await this.seats.allowShare(seat, allow);
    if (!allow) await this.banScreens(seat);
  }

  async close(room: string, now: Date): Promise<boolean> {
    await this.api.closeChannel(room, BRIEFLY_S);
    await this.rooms.closed(room, now);
    return true;
  }

  /** A leave Agora never told us of would keep a room open here, so Agora is asked too. */
  async list(): Promise<LiveRoom[]> {
    const open = await this.rooms.open(new Date());
    const asked = open.map(async (room) => ({ room, inside: await this.api.inside(room.name) }));
    const answers = await Promise.all(asked);
    return answers.filter(({ inside }) => !isEmpty(inside)).map(({ room }) => room);
  }

  /** Those that are out are forgotten, so the tenth stop asks Agora no more than the first. */
  private async banScreens(seat: Seat): Promise<void> {
    const missed = await this.ban(seat.room, screensOf(seat));
    await this.seats.toBan(
      seat.uid,
      missed.map(({ uid }) => uid),
    );
    assertOut(missed);
  }

  private ban(room: string, uids: readonly number[]): Promise<BanMiss[]> {
    return this.api.banUids(room, uids, TOKEN_TTL_S);
  }

  private async banLater(room: string, uids: readonly number[]): Promise<void> {
    const missed = await this.ban(room, uids);
    if (missed.length > 0) this.log.warn(`${room}: ${missed.length} old numbers not banned`);
  }

  private async seated({ room, identity }: RoomPerson): Promise<Seat> {
    const seat = await this.seats.seatOf(room, identity);
    if (seat?.removed_at !== null) throw notFound('participant_not_found');
    return seat;
  }
}
