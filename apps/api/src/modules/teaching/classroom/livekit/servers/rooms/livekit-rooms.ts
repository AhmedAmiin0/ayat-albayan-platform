import { Inject, Injectable, Logger } from '@nestjs/common';
import type { LivekitEnv } from '@/config/env/env';
import {
  CLOUD_KEEPS,
  CLOUD_OPENS,
  mayLeaveCloud,
  unheardSendsLocal,
  wantedServer,
} from '@/modules/teaching/classroom/livekit/servers/room-server.rule';
import { RoomServerPins } from '@/modules/teaching/classroom/livekit/servers/room-server-pins';
import { RoomServerRepo } from '@/modules/teaching/classroom/livekit/servers/room-server.repo';
import type {
  LivekitServer,
  Probe,
  ServerChoice,
} from '@/modules/teaching/classroom/livekit/servers/room-servers.types';
import { ServerPeople } from '@/modules/teaching/classroom/livekit/servers/server-people';
import type { RoomVisit } from './room-visit.types';

const choiceOf = ({ settings, state }: RoomVisit): ServerChoice => ({
  mode: settings.classroom_server,
  limitHours: settings.classroom_cloud_hours,
  state,
});

/** The two LiveKit servers (docs/80 §2): which one a room opens on, and leaving LiveKit Cloud. */
@Injectable()
export class LivekitRooms {
  private readonly log = new Logger(LivekitRooms.name);

  constructor(
    @Inject(RoomServerPins) private readonly pins: Pick<RoomServerPins, 'cloud'>,
    @Inject(RoomServerRepo) private readonly repo: Pick<RoomServerRepo, 'moveToLocal'>,
    @Inject(ServerPeople) private readonly people: ServerPeople,
  ) {}

  /** LIVEKIT_CLOUD_* are set. */
  get hasCloud(): boolean {
    return this.pins.cloud !== null;
  }

  /** The settings to mint a token with; a Cloud room is on our server once its keys are gone. */
  settingsOf(server: LivekitServer, local: LivekitEnv): LivekitEnv {
    const on: Record<LivekitServer, LivekitEnv> = { cloud: this.pins.cloud ?? local, local };
    return on[server];
  }

  /** The server a room opens on, or moves to when it leaves Agora. */
  async pick(v: RoomVisit): Promise<LivekitServer> {
    const { cloud } = this.pins;
    const choice = choiceOf(v);
    if (!cloud) return 'local';
    if (unheardSendsLocal(choice)) {
      this.log.warn(`${v.room} on our server: no LiveKit Cloud webhook came, see docs/80 §4`);
    }
    return wantedServer(choice) === 'cloud' ? this.cloudOrLocal(v, cloud) : 'local';
  }

  /** Someone is inside on either server: such a room must not open on Agora. */
  async occupied({ room, local }: RoomVisit): Promise<boolean> {
    const servers = [local, this.pins.cloud].filter((config) => config !== null);
    const inside = await Promise.all(servers.map((config) => this.people.probe(config, room)));
    return inside.includes('someone');
  }

  /** A room stored on LiveKit Cloud: it stays, or moves to our server once empty and over time. */
  async keep(v: RoomVisit): Promise<LivekitServer> {
    const { cloud } = this.pins;
    if (!cloud) return 'local';
    if (!mayLeaveCloud(v.state, wantedServer(choiceOf(v)), v.now)) return 'cloud';
    const inside = await this.people.settled(cloud, v.room);
    return CLOUD_KEEPS[inside] === 'cloud' ? 'cloud' : this.move(v.room, cloud, inside);
  }

  /**
   * People already in it locally (joined before LiveKit Cloud was set up) keep it local; our
   * server not answering never pins a room to it. Cloud must take its key: minting is offline.
   */
  private async cloudOrLocal(v: RoomVisit, cloud: LivekitEnv): Promise<LivekitServer> {
    const [here, there] = await Promise.all([
      this.people.probe(v.local, v.room),
      this.people.probe(cloud, v.room),
    ]);
    if (here === 'someone') return 'local';
    const server = CLOUD_OPENS[there];
    if (server === 'local') {
      this.log.warn(`${v.room} on our server: LiveKit Cloud answered ${there}`);
    }
    return server;
  }

  /** Closed on Cloud too: whoever was still there is offered a rejoin, which lands here. */
  private async move(room: string, cloud: LivekitEnv, inside: Probe): Promise<LivekitServer> {
    if (inside === 'unknown') {
      this.log.warn(`${room} moves to our server: LiveKit Cloud did not say who is inside`);
    }
    await this.repo.moveToLocal(room);
    this.people.dropRoom(cloud, room);
    return 'local';
  }
}
