import { Inject, Injectable, Logger } from '@nestjs/common';
import type { LivekitEnv } from '@/config/env/env';
import { ClassroomSettings } from '@/modules/teaching/classroom/classroom.settings';
import {
  CLOUD_KEEPS,
  CLOUD_OPENS,
  mayLeaveCloud,
  unheardSendsLocal,
  wantedServer,
} from './room-server.rule';
import { RoomServerPins } from './room-server-pins';
import { RoomServerRepo } from './room-server.repo';
import type { Probe, RoomServer, RoomServerState } from './room-servers.types';
import { ServerPeople } from './server-people';

interface Servers {
  room: string;
  local: LivekitEnv;
  cloud: LivekitEnv;
}

interface Joining {
  state: RoomServerState;
  want: RoomServer;
  unheard: boolean;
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
    const joining = await this.read(room, now);
    const server = joining.state.server
      ? await this.keep(servers, joining)
      : await this.open(servers, joining);
    return servers[server];
  }

  private async read(room: string, now: Date): Promise<Joining> {
    const [state, s] = await Promise.all([this.repo.state(room), this.settings.read()]);
    const choice = { mode: s.classroom_server, limitHours: s.classroom_cloud_hours, state };
    return { state, want: wantedServer(choice), unheard: unheardSendsLocal(choice), now };
  }

  private async open(s: Servers, j: Joining): Promise<RoomServer> {
    const server = j.want === 'cloud' ? await this.cloudOrLocal(s) : 'local';
    if (j.unheard) {
      this.log.warn(`${s.room} on our server: no LiveKit Cloud webhook came, see docs/80 §4`);
    }
    const pinned = await this.repo.pin(s.room, server);
    this.log.log(`${s.room} on ${pinned}, cloud minutes this month: ${j.state.used_minutes}`);
    return pinned;
  }

  /**
   * People already in it locally (joined before LiveKit Cloud was set up) keep it local; our
   * server not answering never pins a room to it. Cloud must take its key: minting is offline.
   */
  private async cloudOrLocal(s: Servers): Promise<RoomServer> {
    const [here, there] = await Promise.all([
      this.people.probe(s.local, s.room),
      this.people.probe(s.cloud, s.room),
    ]);
    if (here === 'someone') return 'local';
    const server = CLOUD_OPENS[there];
    if (server === 'local')
      this.log.warn(`${s.room} on our server: LiveKit Cloud answered ${there}`);
    return server;
  }

  private async keep(s: Servers, j: Joining): Promise<RoomServer> {
    const leaving = j.state.server === 'cloud' && mayLeaveCloud(j.state, j.want, j.now);
    if (!leaving) return j.state.server ?? 'local';
    const inside = await this.people.settled(s.cloud, s.room);
    return CLOUD_KEEPS[inside] === 'cloud' ? 'cloud' : this.move(s, inside);
  }

  /** Closed on Cloud too: whoever was still there is offered a rejoin, which lands here. */
  private async move(s: Servers, inside: Probe): Promise<RoomServer> {
    if (inside === 'unknown') {
      this.log.warn(`${s.room} moves to our server: LiveKit Cloud did not say who is inside`);
    }
    await this.repo.moveToLocal(s.room);
    this.people.dropRoom(s.cloud, s.room);
    return 'local';
  }
}
