import { Inject, Injectable } from '@nestjs/common';
import { LivekitApi } from '@/modules/teaching/classroom/livekit/livekit-api';
import { muteTrack } from '@/modules/teaching/classroom/livekit/livekit-api.mute';
import { grantsFor } from '@/modules/teaching/classroom/livekit/livekit-token';
import { roomsAnswer } from '@/modules/teaching/classroom/livekit/livekit-twirp';
import { liveRooms } from './livekit-rooms';
import { onPerson } from './room-control.errors';
import type {
  LiveRoom,
  MutePerson,
  PersonInRoom,
  RoomControl,
  RoomPerson,
  ShareRight,
} from './room-control.port';

/** Rooms on LiveKit, our own server and Cloud alike: LivekitApi finds which one a room is on. */
@Injectable()
export class LivekitRoomControl implements RoomControl {
  constructor(@Inject(LivekitApi) private readonly api: LivekitApi) {}

  get configured(): boolean {
    return this.api.configured;
  }

  remove(person: RoomPerson): Promise<void> {
    return onPerson(this.api.removeParticipant(person));
  }

  /** Those who left are out already: only Agora has to keep an old token out by a ban. */
  async revokeAndRemove({ room, inside }: PersonInRoom): Promise<void> {
    for (const identity of inside) await onPerson(this.api.revokeAndRemove({ room, identity }));
  }

  mute(person: MutePerson): Promise<void> {
    return onPerson(muteTrack(this.api, person));
  }

  setScreenShare({ room, identity, role, allow }: ShareRight): Promise<void> {
    const data = grantsFor(role, room).canPublishData;
    return onPerson(this.api.setScreenShare({ room, identity, allow, data }));
  }

  /** Egress ends with the room. */
  close(room: string, now: Date): Promise<boolean> {
    return this.api.deleteRoom(room, now);
  }

  async list(): Promise<LiveRoom[]> {
    const method = 'livekit.RoomService/ListRooms';
    const call = { method, body: {}, grant: { roomList: true } };
    return (await this.api.callEach(call, roomsAnswer)).flatMap(liveRooms);
  }
}
