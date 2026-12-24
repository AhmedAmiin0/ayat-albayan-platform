import { Inject, Injectable } from '@nestjs/common';
import type { FetchLike } from '@/common/infra/http/failure';
import type { LivekitEnv } from '@/config/env/env';
import {
  ignoredAnswer,
  isGone,
  LivekitError,
  participantsAnswer,
} from '@/modules/teaching/classroom/livekit/livekit-twirp';
import { peopleIn } from '@/modules/teaching/classroom/livekit/livekit-webhook.room';
import type { RoomLook } from './room-server.schemas';
import { deleteRoomCall, LIVEKIT_HTTP, twirpCall } from './twirp-call';

/** Someone is waiting to join while this is asked. */
const TIMEOUT_MS = 3_000;

/** A wrong key or no permission. 429 passes by itself, so it is no answer rather than a refusal. */
const REFUSALS: ReadonlySet<number> = new Set([401, 403]);

const lookOfFailure = (e: unknown): RoomLook => {
  if (!(e instanceof LivekitError)) return 'silent';
  const answered = REFUSALS.has(e.status) ? 'refused' : 'silent';
  return isGone(e) ? 'empty' : answered;
};

/** One room on the server the caller names, also when its lesson is on the other one. */
@Injectable()
export class ServerPeople {
  constructor(@Inject(LIVEKIT_HTTP) private readonly transport: FetchLike | null) {}

  /** Who is in this room on that server; never throws. */
  async look(config: LivekitEnv, room: string): Promise<RoomLook> {
    const { transport } = this;
    const grant = { roomAdmin: true, room };
    const call = { method: 'livekit.RoomService/ListParticipants', body: { room }, grant };
    const schema = participantsAnswer;
    const input = { config, transport, call, schema, timeoutMs: TIMEOUT_MS };
    return twirpCall(input, new Date()).then(
      (answer) => (peopleIn(answer).length > 0 ? 'people' : 'empty'),
      lookOfFailure,
    );
  }

  /** Asks again when there was no answer: one lost answer must not split a running lesson. */
  async lookTwice(config: LivekitEnv, room: string): Promise<RoomLook> {
    const first = await this.look(config, room);
    return first === 'silent' ? this.look(config, room) : first;
  }

  /** Disconnects everyone in this room on that server; already gone counts as done. */
  async closeRoom(config: LivekitEnv, room: string): Promise<void> {
    const { transport } = this;
    const call = deleteRoomCall(room);
    const input = { config, transport, call, schema: ignoredAnswer, timeoutMs: TIMEOUT_MS };
    await twirpCall(input, new Date()).catch((e: unknown) => {
      if (!isGone(e)) throw e;
    });
  }
}
