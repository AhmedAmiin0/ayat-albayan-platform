import { Inject, Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import {
  participantKindSchema,
  type ParticipantEvent,
} from '@/modules/teaching/classroom/livekit/livekit-webhook.room';
import { targetOfRoom } from '@/modules/teaching/classroom/recordings/recording-target';
import { LessonLivePush } from './lesson-live.push';
import { MeetingArrivals } from './meeting-live';
import { RoomHooks } from './room-hooks';
import { RoomPresenceRepo, type PresenceEvent } from './room-presence.repo';

/** A participant's event names who; room_finished names the room only. */
const NEEDS_IDENTITY = z.record(participantKindSchema, z.boolean()).readonly().decode({
  joined: true,
  left: true,
  finished: false,
});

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
 * Never throws: the webhook must acknowledge. A meeting's arrival goes to MeetingArrivals: a room
 * joined with a token minted before the meeting ended (LiveKit creates it again) is closed at once.
 */
@Injectable()
export class RoomPresenceService {
  private readonly log = new Logger(RoomPresenceService.name);
  private readonly apply: Record<ParticipantEvent['kind'], (e: PresenceEvent) => Promise<void>> = {
    joined: (e) => this.joined(e),
    left: (e) => this.left(e),
    finished: (e) => this.presence.leaveAll(e.lessonId, e.at),
  };

  constructor(
    @Inject(RoomPresenceRepo) private readonly presence: RoomPresenceRepo,
    @Inject(LessonLivePush) private readonly live: LessonLivePush,
    @Inject(RoomHooks) private readonly hooks: RoomHooks,
    @Inject(MeetingArrivals) private readonly meetings: MeetingArrivals,
  ) {}

  async record(event: ParticipantEvent, now: Date): Promise<void> {
    const meetingId = meetingJoined(event);
    if (meetingId) return this.meetings.joined({ meetingId, identity: event.identity }, now);
    const e = presenceOf(event, now);
    if (!e) return;
    await this.apply[event.kind](e).catch((err: unknown) => {
      this.log.warn(`presence ${event.kind} ${event.room}: ${String(err)}`);
    });
  }

  private async joined(e: PresenceEvent): Promise<void> {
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
