import { Inject, Injectable, Logger } from '@nestjs/common';
import type { LivekitEnv } from '@/config/env/env';
import { ClassroomSettings } from '@/modules/teaching/classroom/classroom.settings';
import { mayLeaveCloud, wantedServer } from './room-server.rule';
import { RoomServerPins } from './room-server-pins';
import { RoomServerRepo } from './room-server.repo';
import type { RoomServer, RoomServerState } from './room-servers.types';
import { ServerPeople } from './server-people';

interface Servers {
  room: string;
  local: LivekitEnv;
  cloud: LivekitEnv;
}

interface Joining {
  state: RoomServerState;
  want: RoomServer;
  now: Date;
}

/**
 * Picks the LiveKit server of a room at its first join (docs/80 §2) and keeps every later join
 * there: people on two servers never meet, so a room with anyone inside does not move.
 */
@Injectable()
export class RoomServers {
  private readonly log = new Logger(RoomServers.name);

  constructor(
    @Inject(RoomServerPins) private readonly pins: RoomServerPins,
    @Inject(RoomServerRepo) private readonly repo: RoomServerRepo,
    @Inject(ClassroomSettings) private readonly settings: ClassroomSettings,
    @Inject(ServerPeople) private readonly people: ServerPeople,
  ) {}

  /** The settings to mint this join's token with. */
  async admit(room: string, local: LivekitEnv, now: Date): Promise<LivekitEnv> {
    const { cloud } = this.pins;
    if (!cloud) return local;
    const servers: Servers = { room, local, cloud };
    const [state, want] = await this.read(room);
    const server = state.server
      ? await this.keep(servers, { state, want, now })
      : await this.open(servers, state, want);
    return servers[server];
  }

  private async read(room: string): Promise<[RoomServerState, RoomServer]> {
    const [state, s] = await Promise.all([this.repo.state(room), this.settings.read()]);
    const limitHours = s.classroom_cloud_hours;
    return [state, wantedServer({ mode: s.classroom_server, limitHours, state })];
  }

  /** People already in it locally (joined before LiveKit Cloud was set up) keep it local. */
  private async open(s: Servers, state: RoomServerState, want: RoomServer): Promise<RoomServer> {
    const stays = want === 'cloud' && (await this.people.anyIn(s.local, s.room));
    const server = await this.repo.pin(s.room, stays ? 'local' : want);
    this.log.log(`${s.room} on ${server}, cloud minutes this month: ${state.used_minutes}`);
    return server;
  }

  private async keep(s: Servers, { state, want, now }: Joining): Promise<RoomServer> {
    if (state.server !== 'cloud') return 'local';
    const moves = mayLeaveCloud(state, want, now) && !(await this.people.anyIn(s.cloud, s.room));
    if (moves) await this.repo.moveToLocal(s.room);
    return moves ? 'local' : 'cloud';
  }
}
