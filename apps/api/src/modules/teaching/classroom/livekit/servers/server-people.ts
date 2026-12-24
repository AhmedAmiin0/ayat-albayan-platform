import { errorMessage } from '@ab/core';
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { FetchLike } from '@/common/infra/http/failure';
import type { LivekitEnv } from '@/config/env/env';
import {
  ignoredAnswer,
  LivekitError,
  participantsAnswer,
} from '@/modules/teaching/classroom/livekit/livekit-twirp';
import { peopleIn } from '@/modules/teaching/classroom/livekit/livekit-webhook.room';
import type { Probe } from './room-servers.types';
import { LIVEKIT_HTTP, twirpCall } from './twirp-call';

/** A join waits on these calls, and the apps cut a join at 30 s. */
const ASK_MS = 5_000;

function probeOfError(e: unknown): Probe {
  if (!(e instanceof LivekitError) || e.status >= 500) return 'unknown';
  return e.code === 'not_found' ? 'absent' : 'refused';
}

/** Who is inside a room on one server, and closing a room there. */
@Injectable()
export class ServerPeople {
  private readonly log = new Logger(ServerPeople.name);

  constructor(@Inject(LIVEKIT_HTTP) private readonly transport: FetchLike | null) {}

  /** One ListParticipants, at most 5 s; never throws. */
  probe(config: LivekitEnv, room: string): Promise<Probe> {
    const { transport } = this;
    const grant = { roomAdmin: true, room };
    const method = 'livekit.RoomService/ListParticipants';
    const call = { method, body: { room }, grant, timeoutMs: ASK_MS };
    return twirpCall({ config, transport, call, schema: participantsAnswer }, new Date()).then(
      (answer): Probe => (peopleIn(answer).length > 0 ? 'someone' : 'nobody'),
      probeOfError,
    );
  }

  /** As probe, asked once more when the first try got no answer. */
  async settled(config: LivekitEnv, room: string): Promise<Probe> {
    const first = await this.probe(config, room);
    return first === 'unknown' ? this.probe(config, room) : first;
  }

  /**
   * DeleteRoom, best effort and not awaited: whoever is still inside is put out and offered a
   * rejoin, which lands on the room's current server. It never fails or delays the caller.
   */
  dropRoom(config: LivekitEnv, room: string): void {
    const { transport } = this;
    const method = 'livekit.RoomService/DeleteRoom';
    const call = { method, body: { room }, grant: { roomCreate: true }, timeoutMs: ASK_MS };
    void twirpCall({ config, transport, call, schema: ignoredAnswer }, new Date()).catch(
      (e: unknown) => {
        this.log.warn(`close ${room} on ${config.url}: ${errorMessage(e)}`);
      },
    );
  }
}
