import { errorMessage } from '@ab/core';
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { z } from 'zod';
import type { FetchLike } from '@/common/infra/http/failure';
import {
  CLASSROOM_CONFIG,
  classroomConfigOf,
  type ClassroomConfigSource,
} from '@/modules/teaching/classroom/classroom.config';
import { ignoredAnswer, LivekitError, NO_PERMISSION } from './livekit-twirp';
import { LIVEKIT_HTTP, RoomServerPins, twirpCall, type TwirpCall } from './servers';

export { LivekitError } from './livekit-twirp';
export { LIVEKIT_HTTP, twirpBase } from './servers';

/** Already gone (Twirp not_found): a remove or a close that counts as done. */
const isGone = (e: unknown): boolean => e instanceof LivekitError && e.code === 'not_found';

/**
 * LiveKit's server API (Twirp over JSON, no SDK): one short-lived server token per call, sent to
 * the server the room is on. Every method throws when LiveKit is not configured or answers non-2xx.
 */
@Injectable()
export class LivekitApi {
  private readonly log = new Logger(LivekitApi.name);

  constructor(
    @Inject(CLASSROOM_CONFIG) private readonly source: ClassroomConfigSource,
    @Inject(LIVEKIT_HTTP) private readonly transport: FetchLike | null,
    @Inject(RoomServerPins) private readonly pins?: RoomServerPins,
  ) {}

  /** LIVEKIT_* are set. */
  get configured(): boolean {
    return classroomConfigOf(this.source) !== null;
  }

  /** One Twirp method; its answer parsed by that method's schema (livekit-twirp.ts). */
  async call<S extends z.ZodType>(
    input: TwirpCall,
    schema: S,
    now = new Date(),
  ): Promise<z.output<S>> {
    const { transport } = this;
    const local = this.local();
    const cloud = this.pins?.cloud && (await this.pins.cloudOf(input.room ?? input.grant.room));
    const config = cloud ?? local;
    return twirpCall({ config, transport, call: input, schema }, now);
  }

  /** The same call on every server; one that fails is left out, and when all fail this throws. */
  async callEach<S extends z.ZodType>(call: TwirpCall, schema: S): Promise<z.output<S>[]> {
    const { transport } = this;
    const now = new Date();
    const configs = [this.local(), this.pins?.cloud].filter((c) => c != null);
    const settled = await Promise.allSettled(
      configs.map((config) => twirpCall({ config, transport, call, schema }, now)),
    );
    const failures = settled.flatMap((s) => (s.status === 'rejected' ? [s.reason as unknown] : []));
    if (failures.length === configs.length) throw failures[0];
    failures.forEach((e) => this.log.warn(`${call.method}: ${errorMessage(e)}`));
    return settled.flatMap((s) => (s.status === 'fulfilled' ? [s.value] : []));
  }

  private local() {
    const config = classroomConfigOf(this.source);
    if (!config) throw new LivekitError(503, 'not_configured');
    return config;
  }

  /** Disconnects one participant now. Already gone (not_found) counts as done. */
  async removeParticipant(input: { room: string; identity: string }): Promise<void> {
    const grant = { roomAdmin: true, room: input.room };
    const method = 'livekit.RoomService/RemoveParticipant';
    await this.call({ method, body: input, grant }, ignoredAnswer).catch((e: unknown) => {
      if (!isGone(e)) throw e;
    });
  }

  /** Permissions revoked, then disconnected; already gone counts as done. */
  async revokeAndRemove(input: { room: string; identity: string }): Promise<void> {
    const grant = { roomAdmin: true, room: input.room };
    const body = { ...input, permission: NO_PERMISSION };
    const method = 'livekit.RoomService/UpdateParticipant';
    await this.call({ method, body, grant }, ignoredAnswer).catch((e: unknown) => {
      if (!isGone(e)) throw e;
    });
    await this.removeParticipant(input);
  }

  /**
   * UpdateParticipant replaces the whole permission, so subscribe stays on and data stays what the
   * target's token had (`data`: a guardian publishes none).
   */
  async setScreenShare(
    input: { room: string; identity: string; allow: boolean; data: boolean },
  ): Promise<void> {
    const screen = input.allow ? ['SCREEN_SHARE', 'SCREEN_SHARE_AUDIO'] : [];
    const permission = {
      can_subscribe: true,
      can_publish: true,
      can_publish_data: input.data,
      can_publish_sources: ['CAMERA', 'MICROPHONE', ...screen],
    };
    const body = { room: input.room, identity: input.identity, permission };
    const method = 'livekit.RoomService/UpdateParticipant';
    await this.call({ method, body, grant: { roomAdmin: true, room: input.room } }, ignoredAnswer);
  }

  /** Already gone (not_found) counts as done and returns false; egress ends with the room. */
  async deleteRoom(room: string, now = new Date()): Promise<boolean> {
    const input = { method: 'livekit.RoomService/DeleteRoom', body: { room }, room };
    return this.call({ ...input, grant: { roomCreate: true } }, ignoredAnswer, now).then(
      () => true,
      (e: unknown) => {
        if (isGone(e)) return false;
        throw e;
      },
    );
  }

  /**
   * Creates the room ahead of its first participant (an egress needs an existing room). Returns
   * the existing room when it is already there. Ten empty minutes before LiveKit closes it.
   */
  async createRoom(room: string): Promise<void> {
    const body = { name: room, empty_timeout: 600 };
    const method = 'livekit.RoomService/CreateRoom';
    await this.call({ method, body, grant: { roomCreate: true }, room }, ignoredAnswer);
  }
}
