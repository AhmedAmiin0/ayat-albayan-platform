import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import {
  CLASSROOM_CLOUD_CONFIG,
  CLASSROOM_CONFIG,
  type ClassroomConfig,
  classroomConfigOf,
  type ClassroomConfigSource,
} from '@/modules/teaching/classroom/classroom.config';
import { verifyWebhook } from '@/modules/teaching/classroom/livekit/livekit-webhook';
import type { ParticipantEvent } from '@/modules/teaching/classroom/livekit/livekit-webhook.room';
import { CloudMeter } from './cloud-meter';
import { RoomServerRepo } from './room-server.repo';
import type { RoomServer } from './room-server.schemas';
import type { WebhookPost } from './room-servers.types';

/** Which server posted a webhook: each signs with its own secret; anyone else gets a 401. */
@Injectable()
export class WebhookIntake {
  constructor(
    @Inject(CLASSROOM_CONFIG) private readonly local: ClassroomConfigSource,
    @Inject(CLASSROOM_CLOUD_CONFIG) private readonly cloud: ClassroomConfigSource,
    @Inject(CloudMeter) private readonly meter: Pick<CloudMeter, 'record'>,
    @Inject(RoomServerRepo) private readonly rooms: Pick<RoomServerRepo, 'serverOf'>,
  ) {}

  signedBy(post: WebhookPost, now: Date): RoomServer {
    const signs = (config: ClassroomConfig): boolean =>
      config !== null && verifyWebhook({ ...post, config, now });
    if (signs(classroomConfigOf(this.cloud))) return 'cloud';
    if (signs(classroomConfigOf(this.local))) return 'local';
    throw new UnauthorizedException();
  }

  /** Only LiveKit Cloud has a monthly limit, so only its stays are counted. */
  async count(moved: ParticipantEvent, server: RoomServer, now: Date): Promise<void> {
    if (server === 'cloud') await this.meter.record(moved, now);
  }

  /**
   * LiveKit Cloud ends a room some seconds after the last person left it. When the room moved
   * meanwhile, the people now inside are on our server and that end is not theirs.
   */
  async isOldRoomEnd(moved: ParticipantEvent, server: RoomServer): Promise<boolean> {
    const ends = server === 'cloud' && moved.kind === 'finished';
    return ends && (await this.rooms.serverOf(moved.room)) === 'local';
  }
}
