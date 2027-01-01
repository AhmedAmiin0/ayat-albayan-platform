import { errorMessage } from '@ab/core';
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ParticipantEvent } from '@/modules/teaching/classroom/livekit/livekit-webhook.room';
import { RoomServerRepo } from './room-server.repo';

/** The event with its time settled: LiveKit's own, else when it arrived. */
interface Timed extends ParticipantEvent {
  at: string;
}

/**
 * Counts everyone's time on LiveKit Cloud from its webhooks, as LiveKit bills it: each connection
 * from its join to its leave. Never throws: the webhook must acknowledge.
 */
@Injectable()
export class CloudMeter {
  private readonly log = new Logger(CloudMeter.name);
  private readonly apply: Record<ParticipantEvent['kind'], (e: Timed) => Promise<void>> = {
    joined: (e) => this.opened(e),
    left: async (e) => {
      await this.opened(e);
      await this.repo.closed(e.sid, e.at);
    },
    finished: (e) => this.repo.closeRoom(e.room, e.at),
  };

  constructor(@Inject(RoomServerRepo) private readonly repo: RoomServerRepo) {}

  async record(event: ParticipantEvent, now: Date): Promise<void> {
    const timed = { ...event, at: event.at ?? now.toISOString() };
    await this.apply[event.kind](timed).catch((e: unknown) => {
      this.log.warn(`cloud time ${event.kind} ${event.room}: ${errorMessage(e)}`);
    });
  }

  private opened(e: Timed): Promise<void> {
    return this.repo.opened({ sid: e.sid, room: e.room, joinedAt: e.joinedAt ?? e.at });
  }
}
