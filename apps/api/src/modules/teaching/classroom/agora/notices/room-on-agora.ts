import { errorMessage } from '@ab/core';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { AgoraApi } from '@/modules/teaching/classroom/agora/rest';
import { TOKEN_TTL_S } from '@/modules/teaching/classroom/livekit/livekit-token';
import { RoomServerRepo } from '@/modules/teaching/classroom/livekit/servers';
import type { AgoraNotice } from './agora-notice.types';

/** Is the room of a notice still on Agora? The rule of WebhookIntake.accept, for Agora. */
@Injectable()
export class RoomOnAgora {
  private readonly log = new Logger(RoomOnAgora.name);

  constructor(
    @Inject(RoomServerRepo) private readonly servers: Pick<RoomServerRepo, 'serverOf'>,
    @Inject(AgoraApi) private readonly api: Pick<AgoraApi, 'closeChannel'>,
  ) {}

  /**
   * false for the end of a room that moved, which must not mark everyone gone from where it is
   * now. A join there came with a token minted before the move: that channel is closed, and its
   * people rejoin the others. Joins and leaves still pass: identities are new at each join.
   */
  async accepts({ kind, room }: AgoraNotice): Promise<boolean> {
    const current = await this.isCurrent(room);
    if (!current && kind === 'joined') void this.close(room);
    return current || kind !== 'finished';
  }

  /** A failed read counts as current: a hiccup must not put a whole lesson out. */
  private async isCurrent(room: string): Promise<boolean> {
    return this.servers.serverOf(room).then(
      (server: string | null) => server === 'agora',
      (e: unknown) => {
        this.log.warn(`server of ${room}: ${errorMessage(e)}`);
        return true;
      },
    );
  }

  /** Not waited for: Agora wants its answer in ten seconds. No older token outlives this ban. */
  private async close(room: string): Promise<void> {
    await this.api.closeChannel(room, TOKEN_TTL_S).catch((e: unknown) => {
      this.log.warn(`closing ${room} on agora: ${errorMessage(e)}`);
    });
  }
}
