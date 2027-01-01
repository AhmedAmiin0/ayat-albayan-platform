import { errorMessage } from '@ab/core';
import { Inject, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import {
  CLASSROOM_CONFIG,
  type ClassroomConfig,
  classroomConfigOf,
  type ClassroomConfigSource,
} from '@/modules/teaching/classroom/classroom.config';
import { verifyWebhook } from '@/modules/teaching/classroom/livekit/livekit-webhook';
import type { ParticipantEvent } from '@/modules/teaching/classroom/livekit/livekit-webhook.room';
import { CloudMeter } from './cloud-meter';
import { RoomServerPins } from './room-server-pins';
import type { RoomServer, WebhookPost } from './room-servers.types';
import { ServerPeople } from './server-people';

/** Which server posted a webhook: each signs with its own secret; anyone else gets a 401. */
@Injectable()
export class WebhookIntake {
  private readonly log = new Logger(WebhookIntake.name);

  constructor(
    @Inject(CLASSROOM_CONFIG) private readonly local: ClassroomConfigSource,
    @Inject(RoomServerPins) private readonly pins: Pick<RoomServerPins, 'cloud' | 'currentOf'>,
    @Inject(CloudMeter) private readonly meter: Pick<CloudMeter, 'record'>,
    @Inject(ServerPeople) private readonly people: Pick<ServerPeople, 'dropRoom'>,
  ) {}

  signedBy(post: WebhookPost, now: Date): RoomServer {
    const signs = (config: ClassroomConfig): boolean =>
      config !== null && verifyWebhook({ ...post, config, now });
    if (signs(this.pins.cloud)) return 'cloud';
    if (signs(classroomConfigOf(this.local))) return 'local';
    throw new UnauthorizedException();
  }

  /**
   * Counts the time on LiveKit Cloud (only it has a monthly limit); false for a room_finished from
   * a server the room is not on, which must not mark everyone gone from the current one. A join
   * there came with a token minted before the room moved: that room is closed, and its people
   * rejoin the others. Joins and leaves still pass: identities are new at each join.
   */
  async accept(moved: ParticipantEvent, server: RoomServer, now: Date): Promise<boolean> {
    if (server === 'cloud') await this.meter.record(moved, now);
    const current = await this.isCurrent(moved.room, server);
    if (!current && moved.kind === 'joined') this.close(moved.room, server);
    return current || moved.kind !== 'finished';
  }

  /** Without Cloud keys every room is ours; a failed read never fails the webhook. */
  private async isCurrent(room: string, server: RoomServer): Promise<boolean> {
    if (!this.pins.cloud) return true;
    return this.pins.currentOf(room).then(
      (current) => current === server,
      (e: unknown) => {
        this.log.warn(`server of ${room}: ${errorMessage(e)}`);
        return true;
      },
    );
  }

  private close(room: string, server: RoomServer): void {
    const configs = { cloud: this.pins.cloud, local: classroomConfigOf(this.local) };
    const config = configs[server];
    if (config) this.people.dropRoom(config, room);
  }
}
