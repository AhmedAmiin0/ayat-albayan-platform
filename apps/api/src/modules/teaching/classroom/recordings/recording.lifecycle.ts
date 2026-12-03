import { Injectable, Logger } from '@nestjs/common';
import { LivekitApi } from '@/modules/teaching/classroom/livekit/livekit-api';
import {
  ignoredAnswer,
  participantsAnswer,
} from '@/modules/teaching/classroom/livekit/livekit-twirp';
import { peopleIn } from '@/modules/teaching/classroom/livekit/livekit-webhook.room';
import { RecordingRepo } from './recording.repo';
import { RecordingStarter } from './recording.starter';
import { targetOfRoom } from './recording-target';
import type { RoomTarget } from '@ab/schedule';

/**
 * Keeps «every room recorded» true between joins, driven by LiveKit's webhook: an egress that
 * ended while people are still in the room (a crash, a limit) is started again; the last person
 * leaving stops the running egress, so an empty room is not recorded. Never throws (the webhook
 * must acknowledge), every failure is logged.
 */
@Injectable()
export class RecordingLifecycle {
  private readonly log = new Logger(RecordingLifecycle.name);

  constructor(
    private readonly livekit: LivekitApi,
    private readonly queries: RecordingRepo,
    private readonly starter: RecordingStarter,
  ) {}

  /** A failed egress is not retried, so a broken recorder cannot loop; next join retries. */
  async afterEgressEnded(input: {
    room: string | null;
    status: 'done' | 'failed';
  }): Promise<'restarted' | 'idle'> {
    const { room } = input;
    const target = targetOfRoom(room);
    if (input.status !== 'done' || !target || !room || !this.starter.configured) return 'idle';
    return this.restart(room, target);
  }

  /** Someone is still in the room: record it again. */
  private async restart(room: string, target: RoomTarget): Promise<'restarted' | 'idle'> {
    try {
      if ((await this.people(room)).length === 0) return 'idle';
      return (await this.starter.startFor(target)) === 'started' ? 'restarted' : 'idle';
    } catch (e) {
      this.log.warn(`recording restart check failed for ${room}: ${String(e)}`);
      return 'idle';
    }
  }

  /** After participant_left: stop the room's running egress once nobody is left. */
  async afterLeft(input: { room: string; identity: string }): Promise<'stopped' | 'idle'> {
    const target = targetOfRoom(input.room);
    if (!target || !this.livekit.configured) return 'idle';
    try {
      if ((await this.people(input.room, input.identity)).length > 0) return 'idle';
      const egressId = await this.queries.runningEgress(target);
      if (!egressId) return 'idle';
      const stop = { method: 'livekit.Egress/StopEgress', body: { egress_id: egressId } };
      await this.livekit.call({ ...stop, grant: { roomRecord: true } }, ignoredAnswer);
      return 'stopped';
    } catch (e) {
      this.log.warn(`recording stop failed for ${input.room}: ${String(e)}`);
      return 'idle';
    }
  }

  private async people(room: string, except = ''): Promise<string[]> {
    const list = { method: 'livekit.RoomService/ListParticipants', body: { room } };
    const grant = { roomAdmin: true, room };
    const answer = await this.livekit.call({ ...list, grant }, participantsAnswer);
    return peopleIn(answer, except);
  }
}
