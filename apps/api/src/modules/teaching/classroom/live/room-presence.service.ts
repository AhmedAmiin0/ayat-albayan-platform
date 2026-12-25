import { Inject, Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import {
  participantKindSchema,
  type ParticipantEvent,
} from '@/modules/teaching/classroom/livekit/livekit-webhook.room';
import { targetOfRoom } from '@/modules/teaching/classroom/recordings/recording-target';
import { EndedRooms } from './ended-rooms';
import { LessonLivePush } from './lesson-live.push';
import { RoomHooks } from './room-hooks';
import { RoomPresenceRepo, type PresenceEvent } from './room-presence.repo';

/** A participant's event names who; room_finished names the room only. */
const NEEDS_IDENTITY = z.record(participantKindSchema, z.boolean()).readonly().decode({
  joined: true,
  left: true,
  finished: false,
});

type Applied = (e: PresenceEvent, now: Date) => Promise<void>;

const missingWho = (e: ParticipantEvent): boolean => NEEDS_IDENTITY[e.kind] && e.identity === '';

/**
 * The lesson behind a lesson room's event, at the event's own time (the receipt time only when
 * LiveKit sent none); null for a meeting, or a participant event without an identity.
 */
function presenceOf(e: ParticipantEvent, now: Date): PresenceEvent | null {
  const target = targetOfRoom(e.room);
  if (target?.kind !== 'lesson' || missingWho(e)) return null;
  return { lessonId: target.id, identity: e.identity, at: e.at ?? now.toISOString() };
}

/** The meeting whose room someone just joined; null for any other event or room. */
function meetingJoined(e: ParticipantEvent): string | null {
  const target = targetOfRoom(e.room);
  return e.kind === 'joined' && target?.kind === 'meeting' ? target.id : null;
}

/**
 * Never throws: the webhook must acknowledge. A room joined with a token minted before its end is
 * closed again (EndedRooms), and who came into it is not inside a lesson.
 */
@Injectable()
export class RoomPresenceService {
  private readonly log = new Logger(RoomPresenceService.name);
  private readonly apply: Record<ParticipantEvent['kind'], Applied> = {
    joined: (e, now) => this.joined(e, now),
    left: (e) => this.left(e),
    finished: (e) => this.presence.leaveAll(e.lessonId, e.at),
  };

  constructor(
    @Inject(RoomPresenceRepo) private readonly presence: RoomPresenceRepo,
    @Inject(LessonLivePush) private readonly live: LessonLivePush,
    @Inject(RoomHooks) private readonly hooks: RoomHooks,
    @Inject(EndedRooms) private readonly ended: Pick<EndedRooms, 'meeting' | 'closedAgain'>,
  ) {}

  async record(event: ParticipantEvent, now: Date): Promise<void> {
    const meeting = meetingJoined(event);
    if (meeting) return this.ended.meeting(meeting, now);
    const e = presenceOf(event, now);
    if (!e) return;
    await this.apply[event.kind](e, now).catch((err: unknown) => {
      this.log.warn(`presence ${event.kind} ${event.room}: ${String(err)}`);
    });
  }

  private async joined(e: PresenceEvent, now: Date): Promise<void> {
    if (await this.ended.closedAgain(e.lessonId, now)) return;
    const row = await this.presence.entered(e);
    if (!row) return;
    if (row.role === 'teacher') await this.live.teacherEntered(e.lessonId);
    await this.hooks.joined(e);
  }

  private async left(e: PresenceEvent): Promise<void> {
    await this.presence.left(e);
    await this.hooks.left(e);
  }
}
