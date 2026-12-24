import { createHash } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type { LivekitEnv } from '@/config/env/env';
import {
  CLASSROOM_CONFIG,
  classroomConfigOf,
  type ClassroomConfigSource,
} from '@/modules/teaching/classroom/classroom.config';
import { notConfigured } from '@/modules/teaching/classroom/join/join-gate';
import { mintToken, newIdentity } from '@/modules/teaching/classroom/livekit/livekit-token';
import { RoomServers } from './room-servers';
import type { Joiner, JoinPass } from './room-servers.types';

/** The same at each join of one person, and names nobody in the table that keeps it. */
const personOf = ({ role, name, caller }: Joiner): string =>
  createHash('sha256')
    .update(JSON.stringify([role, name, caller]))
    .digest('hex')
    .slice(0, 16);

/** What a join answers with: the server its room is on, and a token for it. */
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

  async pass(joiner: Joiner, now: Date): Promise<JoinPass> {
    const { room, role, name, ttlSeconds } = joiner;
    const join = { room, person: personOf(joiner) };
    const config = await this.servers.admit(join, this.local());
    const identity = newIdentity(role);
    const token = mintToken(config, { room, role, name, identity, ttlSeconds }, now);
    return { url: config.url, token, identity };
  }
}
