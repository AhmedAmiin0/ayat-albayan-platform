import { Inject, Injectable } from '@nestjs/common';
import type { FetchLike } from '@/common/infra/http/failure';
import type { AgoraEnv } from '@/config/env/env.agora';
import {
  AGORA_CONFIG,
  agoraConfigOf,
  type AgoraConfigSource,
} from '@/modules/teaching/classroom/agora/agora.config';
import type { Probe } from '@/modules/teaching/classroom/livekit/servers/room-servers.types';
import { channelUsersSchema, ruleAnswerSchema } from './agora-answers.schemas';
import { AgoraError } from './agora-error';
import { agoraHttp } from './agora-http';
import { probeOf, probeOfError } from './agora-probe';
import { pacedBans } from './paced-bans';
import type { BanMiss } from './paced-bans.types';

/** Injection token of Agora's transport: a test double, or null for the global fetch. */
export const AGORA_HTTP = Symbol('AGORA_HTTP');

/** A join waits on this call, and the apps cut a join at 30 s. */
const ASK_MS = 5_000;

/** What Agora takes for `time_in_seconds`; to it 0 means «put out, but let back in at once». */
const BAN_S = { min: 10, max: 86_430 };
const banSeconds = (asked: number): number =>
  Math.min(Math.max(Math.ceil(asked), BAN_S.min), BAN_S.max);

interface Rule {
  room: string;
  seconds: number;
  /** Absent: everyone in the room. */
  uid?: number;
}

/** Agora's REST API (docs/82 §3): it knows numbers and channels only, never names. */
@Injectable()
export class AgoraApi {
  constructor(
    @Inject(AGORA_CONFIG) private readonly source: AgoraConfigSource,
    @Inject(AGORA_HTTP) private readonly transport: FetchLike | null,
  ) {}

  /** The five AGORA_* keys are set. */
  get configured(): boolean {
    return agoraConfigOf(this.source) !== null;
  }

  /** The project every call is about; null without the keys. */
  get appId(): string | null {
    return agoraConfigOf(this.source)?.appId ?? null;
  }

  /** Puts these numbers out of the room for `seconds`; answers those it could not, never throws. */
  banUids(room: string, uids: readonly number[], seconds: number): Promise<BanMiss[]> {
    return pacedBans(uids, (uid) => this.ban({ room, uid, seconds }));
  }

  /**
   * Puts everyone out and lets nobody in for `seconds`; throws AgoraError. A lesson that may be
   * reopened on Agora needs a short ban: until it ends, a new token cannot connect either.
   */
  closeChannel(room: string, seconds: number): Promise<void> {
    return this.ban({ room, seconds });
  }

  /** Who Agora says is inside; never throws. */
  async inside(room: string): Promise<Probe> {
    return this.configured ? this.peopleIn(room).catch(probeOfError) : 'refused';
  }

  private async peopleIn(room: string): Promise<Probe> {
    const config = this.config();
    const path = `channel/user/${config.appId}/${encodeURIComponent(room)}`;
    const http = agoraHttp(config, this.transport);
    return probeOf((await http.json({ path, schema: channelUsersSchema, timeoutMs: ASK_MS })).data);
  }

  private async ban({ room, uid, seconds }: Rule): Promise<void> {
    const config = this.config();
    const json = {
      appid: config.appId,
      cname: room,
      ...(uid === undefined ? {} : { uid }),
      time_in_seconds: banSeconds(seconds),
      privileges: ['join_channel'],
    };
    const http = agoraHttp(config, this.transport);
    await http.json({ path: 'kicking-rule', method: 'POST', json, schema: ruleAnswerSchema });
  }

  private config(): AgoraEnv {
    const config = agoraConfigOf(this.source);
    if (!config) throw new AgoraError(503, 'not_configured');
    return config;
  }
}
