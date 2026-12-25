import { Inject, Injectable } from '@nestjs/common';
import type { FetchLike } from '@/common/infra/http/failure';
import {
  AGORA_CONFIG,
  agoraConfigOf,
  type AgoraConfigSource,
} from '@/modules/teaching/classroom/agora/agora.config';
import type { Probe } from '@/modules/teaching/classroom/livekit/servers/room-servers.types';

/** Injection token of Agora's transport: a test double, or null for the global fetch. */
export const AGORA_HTTP = Symbol('AGORA_HTTP');

const notBuilt = (): Promise<never> => Promise.reject(new Error('agora api: not built yet'));

/** Agora's REST API (docs/81 §3): it knows numbers and channels only, never names. */
@Injectable()
export class AgoraApi {
  constructor(
    @Inject(AGORA_CONFIG) private readonly source: AgoraConfigSource,
    @Inject(AGORA_HTTP) protected readonly transport: FetchLike | null,
  ) {}

  /** The five AGORA_* keys are set. */
  get configured(): boolean {
    return agoraConfigOf(this.source) !== null;
  }

  /** Puts these numbers out of the room and keeps them out for `seconds`; throws AgoraError. */
  banUids(_room: string, _uids: readonly number[], _seconds: number): Promise<void> {
    return notBuilt();
  }

  /**
   * Puts everyone out and lets nobody in for `seconds`; throws AgoraError. A lesson that may be
   * reopened on Agora needs a short ban: until it ends, a new token cannot connect either.
   */
  closeChannel(_room: string, _seconds: number): Promise<void> {
    return notBuilt();
  }

  /** Who Agora says is inside; never throws. */
  inside(_room: string): Promise<Probe> {
    return Promise.resolve('unknown');
  }
}
