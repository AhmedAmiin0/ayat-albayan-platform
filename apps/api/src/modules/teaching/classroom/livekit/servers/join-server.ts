import { Inject, Injectable } from '@nestjs/common';
import type { LivekitEnv } from '@/config/env/env';
import {
  CLASSROOM_CONFIG,
  classroomConfigOf,
  type ClassroomConfigSource,
} from '@/modules/teaching/classroom/classroom.config';
import { notConfigured } from '@/modules/teaching/classroom/join/join-gate';
import { RoomServers } from './room-servers';

/** The LiveKit settings a join answers with. */
@Injectable()
export class JoinServer {
  constructor(
    @Inject(CLASSROOM_CONFIG) private readonly source: ClassroomConfigSource,
    @Inject(RoomServers) private readonly servers: Pick<RoomServers, 'admit'>,
  ) {}

  /** The academy's own server; 503 classroom_not_configured when LIVEKIT_* are not set. */
  local(): LivekitEnv {
    const config = classroomConfigOf(this.source);
    if (!config) throw notConfigured();
    return config;
  }

  of(room: string, now: Date): Promise<LivekitEnv> {
    return this.servers.admit(room, this.local(), now);
  }
}
