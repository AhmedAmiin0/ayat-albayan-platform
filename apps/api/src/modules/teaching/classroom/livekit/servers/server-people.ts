import { Inject, Injectable } from '@nestjs/common';
import type { FetchLike } from '@/common/infra/http/failure';
import type { LivekitEnv } from '@/config/env/env';
import {
  LivekitError,
  participantsAnswer,
} from '@/modules/teaching/classroom/livekit/livekit-twirp';
import { peopleIn } from '@/modules/teaching/classroom/livekit/livekit-webhook.room';
import type { RoomLook } from './room-server.schemas';
import { LIVEKIT_HTTP, twirpCall } from './twirp-call';

/** Someone is waiting to join while this is asked. */
const LOOK_TIMEOUT_MS = 3_000;

/** A wrong key, no permission, or a spent plan. */
const REFUSALS: ReadonlySet<number> = new Set([401, 403, 429]);

const lookOfFailure = (e: unknown): RoomLook => {
  if (!(e instanceof LivekitError)) return 'silent';
  const answered = REFUSALS.has(e.status) ? 'refused' : 'silent';
  return e.code === 'not_found' ? 'empty' : answered;
};

@Injectable()
export class ServerPeople {
  constructor(@Inject(LIVEKIT_HTTP) private readonly transport: FetchLike | null) {}

  /** Who is in this room on that server; never throws. */
  async look(config: LivekitEnv, room: string): Promise<RoomLook> {
    const { transport } = this;
    const grant = { roomAdmin: true, room };
    const call = { method: 'livekit.RoomService/ListParticipants', body: { room }, grant };
    const timeoutMs = LOOK_TIMEOUT_MS;
    const input = { config, transport, call, schema: participantsAnswer, timeoutMs };
    return twirpCall(input, new Date()).then(
      (answer) => (peopleIn(answer).length > 0 ? 'people' : 'empty'),
      lookOfFailure,
    );
  }
}
