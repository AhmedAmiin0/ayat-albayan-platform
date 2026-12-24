import { createHash } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type { LivekitEnv } from '@/config/env/env';
import {
  CLASSROOM_CONFIG,
  classroomConfigOf,
  type ClassroomConfigSource,
} from '@/modules/teaching/classroom/classroom.config';
import { notConfigured } from '@/modules/teaching/classroom/join/join-gate';
import { RoomServers } from './room-servers';
import type { Joiner } from './room-servers.types';

/** The same at each join of one person, and names nobody in the table that keeps it. */
const personOf = ({ role, name, principal }: Joiner): string =>
  createHash('sha256')
    .update(JSON.stringify([role, name, principal]))
    .digest('hex')
    .slice(0, 16);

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

  of(joiner: Joiner): Promise<LivekitEnv> {
    const join = { room: joiner.room, person: personOf(joiner) };
    return this.servers.admit(join, this.local());
  }
}
