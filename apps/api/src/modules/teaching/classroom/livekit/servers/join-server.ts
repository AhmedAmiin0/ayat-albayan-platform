import { Inject, Injectable } from '@nestjs/common';
import type { LivekitEnv } from '@/config/env/env';
import { AgoraSeats } from '@/modules/teaching/classroom/agora';
import {
  CLASSROOM_CONFIG,
  classroomConfigOf,
  type ClassroomConfigSource,
} from '@/modules/teaching/classroom/classroom.config';
import { notConfigured } from '@/modules/teaching/classroom/join/join-gate';
import { mintToken } from '@/modules/teaching/classroom/livekit/livekit-token';
import { RoomServers } from './room-servers';
import type { RoomSeat, SeatAsk } from './room-servers.types';

/** Seats one person on the server their room is on. */
@Injectable()
export class JoinServer {
  constructor(
    @Inject(CLASSROOM_CONFIG) private readonly source: ClassroomConfigSource,
    @Inject(RoomServers) private readonly servers: Pick<RoomServers, 'admit'>,
    @Inject(AgoraSeats) private readonly seats: Pick<AgoraSeats, 'take'>,
  ) {}

  /** The academy's own server; 503 classroom_not_configured when LIVEKIT_* are not set. */
  local(): LivekitEnv {
    const config = classroomConfigOf(this.source);
    if (!config) throw notConfigured();
    return config;
  }

  async seat({ engines, ...person }: SeatAsk, now: Date): Promise<RoomSeat> {
    const ask = { room: person.room, local: this.local(), engines };
    const place = await this.servers.admit(ask, now);
    if (place.on === 'agora') return { url: '', ...(await this.seats.take(person, now)) };
    return { url: place.livekit.url, token: mintToken(place.livekit, person, now) };
  }
}
