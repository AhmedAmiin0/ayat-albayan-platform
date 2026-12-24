import { Inject, Injectable, Logger } from '@nestjs/common';
import type { LivekitEnv } from '@/config/env/env';
import { ClassroomSettings } from '@/modules/teaching/classroom/classroom.settings';
import { leavesCloud, mayLeaveCloud, opensOnCloud, wantedServer } from './room-server.rule';
import type { RoomServer } from './room-server.schemas';
import { RoomServerPins } from './room-server-pins';
import { RoomServerRepo } from './room-server.repo';
import type { RoomJoin, ServerChoice } from './room-servers.types';
import { ServerPeople } from './server-people';

type Servers = Record<RoomServer, LivekitEnv>;

/**
 * Picks the LiveKit server of a room at its first join (docs/80 §2) and keeps every later join
 * there: people on two servers never meet, so a room anyone is in, or on the way to, does not move.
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
  async admit(join: RoomJoin, local: LivekitEnv): Promise<LivekitEnv> {
    const { cloud } = this.pins;
    if (!cloud) return local;
    const servers: Servers = { cloud, local };
    const choice = await this.read(join);
    const server = choice.state.server
      ? await this.keep(join, servers, choice)
      : await this.open(join.room, servers, choice);
    return servers[await this.given(join, server)];
  }

  private async read(join: RoomJoin): Promise<ServerChoice> {
    const [state, s] = await Promise.all([this.repo.state(join), this.settings.read()]);
    return { mode: s.classroom_server, limitHours: s.classroom_cloud_hours, state };
  }

  private async open(room: string, servers: Servers, choice: ServerChoice): Promise<RoomServer> {
    const wanted = wantedServer(choice) === 'cloud';
    const opens = wanted && (await this.cloudTakes(room, servers, choice.mode));
    const server = await this.repo.pin(room, opens ? 'cloud' : 'local');
    const { used_minutes: used, unheard } = choice.state;
    const why = unheard ? ' (its webhook is not arriving)' : '';
    this.log.log(`${room} on ${server}, cloud minutes this month: ${used}${why}`);
    return server;
  }

  private async cloudTakes(
    room: string,
    servers: Servers,
    mode: ServerChoice['mode'],
  ): Promise<boolean> {
    const [local, cloud] = await Promise.all([
      this.people.look(servers.local, room),
      this.people.look(servers.cloud, room),
    ]);
    const opens = opensOnCloud(mode, { local, cloud });
    if (!opens) this.log.warn(`${room} not on cloud: cloud ${cloud}, our server ${local}`);
    return opens;
  }

  private async keep(join: RoomJoin, servers: Servers, choice: ServerChoice): Promise<RoomServer> {
    if (choice.state.server === 'local') return 'local';
    if (!mayLeaveCloud(choice)) return 'cloud';
    const { room } = join;
    const look = await this.people.look(servers.cloud, room);
    // Read again: someone may have been given a token while LiveKit Cloud was answering.
    const state = await this.repo.state(join);
    if (!leavesCloud(look, wantedServer(choice), state)) return 'cloud';
    this.log.warn(`${room} moves to our server: cloud ${look}`);
    await this.repo.moveToLocal(room);
    return 'local';
  }

  /** Notes a LiveKit Cloud token, then reads again: a move made meanwhile wins. */
  private async given(join: RoomJoin, server: RoomServer): Promise<RoomServer> {
    if (server === 'local') return server;
    await this.repo.tokenGiven(join);
    return (await this.repo.serverOf(join.room)) ?? server;
  }
}
