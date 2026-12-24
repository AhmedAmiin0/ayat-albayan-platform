import { Inject, Injectable } from '@nestjs/common';
import { egressOutcome } from './livekit-webhook';
import { participantEventOf, type ParticipantEvent } from './livekit-webhook.room';
import { WebhookIntake, type RoomServer, type WebhookPost } from './servers';
import { RoomPresenceService } from '@/modules/teaching/classroom/live/room-presence.service';
import { RecordingLifecycle } from '@/modules/teaching/classroom/recordings/recording.lifecycle';
import { RecordingRepo } from '@/modules/teaching/classroom/recordings/recording.repo';

interface Moved {
  moved: ParticipantEvent;
  server: RoomServer;
}

/** 401 unless one of our servers signed it; other events are acknowledged: LiveKit won't retry. */
@Injectable()
export class LivekitWebhookService {
  constructor(
    @Inject(WebhookIntake) private readonly intake: WebhookIntake,
    private readonly recordings: RecordingRepo,
    private readonly lifecycle: RecordingLifecycle,
    @Inject(RoomPresenceService) private readonly presence: RoomPresenceService,
  ) {}

  async handle(post: WebhookPost, now = new Date()): Promise<void> {
    const server = this.intake.signedBy(post, now);
    const event = parse(post.rawBody);
    const moved = participantEventOf(event);
    if (moved) return this.participant({ moved, server }, now);
    const outcome = egressOutcome(event, now);
    if (!outcome) return;
    const { egressId, status, endedAt, error, sizeBytes } = outcome;
    await this.recordings.finishByEgress(egressId, {
      status,
      endedAt,
      error,
      ...(sizeBytes !== undefined && { sizeBytes }),
    });
    await this.lifecycle.afterEgressEnded({ room: outcome.room, status: outcome.status });
  }

  /**
   * Who is inside now; a leaving participant may also stop the emptied room's recording. Only the
   * room's current server says who is inside: the other one's room is being closed.
   */
  private async participant({ moved, server }: Moved, now: Date): Promise<void> {
    if (!(await this.intake.accept(moved, server, now))) return;
    await this.presence.record(moved, now);
    if (moved.kind === 'left') await this.lifecycle.afterLeft(moved);
  }
}

function parse(raw: Buffer | undefined): unknown {
  try {
    return JSON.parse(raw?.toString('utf8') ?? '');
  } catch {
    return null;
  }
}
