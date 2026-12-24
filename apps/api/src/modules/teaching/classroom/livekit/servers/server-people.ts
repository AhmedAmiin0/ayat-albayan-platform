import { Inject, Injectable } from '@nestjs/common';
import type { FetchLike } from '@/common/infra/http/failure';
import type { LivekitEnv } from '@/config/env/env';
import { participantsAnswer } from '@/modules/teaching/classroom/livekit/livekit-twirp';
import { peopleIn } from '@/modules/teaching/classroom/livekit/livekit-webhook.room';
import { LIVEKIT_HTTP, twirpCall } from './twirp-call';

@Injectable()
export class ServerPeople {
  constructor(@Inject(LIVEKIT_HTTP) private readonly transport: FetchLike | null) {}

  /** Is anyone in this room on that server? No room there, or a server that is down: no. */
  async anyIn(config: LivekitEnv, room: string): Promise<boolean> {
    const { transport } = this;
    const grant = { roomAdmin: true, room };
    const call = { method: 'livekit.RoomService/ListParticipants', body: { room }, grant };
    return twirpCall({ config, transport, call, schema: participantsAnswer }, new Date()).then(
      (answer) => peopleIn(answer).length > 0,
      () => false,
    );
  }
}
