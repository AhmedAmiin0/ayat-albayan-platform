import { errorMessage } from '@ab/core';
import type { RoomTarget } from '@ab/schedule';
import { Injectable, Logger } from '@nestjs/common';
import { type LiveRoom, RoomControlRegistry } from '@/modules/teaching/classroom/engines';
import { LivekitApi, LivekitError } from '@/modules/teaching/classroom/livekit/livekit-api';
import { ignoredAnswer } from '@/modules/teaching/classroom/livekit/livekit-twirp';
import { RecordingRepo } from '@/modules/teaching/classroom/recordings/recording.repo';
import { roomNameOf } from '@/modules/teaching/classroom/recordings/recording-target';

/** A running recording is stopped first so its file is kept; every method throws on failure. */
@Injectable()
export class RoomCloser {
  private readonly log = new Logger(RoomCloser.name);

  constructor(
    private readonly rooms: RoomControlRegistry,
    private readonly recordings: RecordingRepo,
    private readonly livekit: LivekitApi,
  ) {}

  /** LIVEKIT_* are set (else the job only ends meetings in the database). */
  get configured(): boolean {
    return this.rooms.configured;
  }

  /** The open rooms of every engine; one that fails is left out, and when all fail this throws. */
  async list(): Promise<LiveRoom[]> {
    const settled = await Promise.allSettled(this.rooms.all().map((control) => control.list()));
    const failures = settled.flatMap((s) => (s.status === 'rejected' ? [s.reason as unknown] : []));
    if (failures.length === settled.length) throw failures[0];
    failures.forEach((e) => this.log.warn(`list rooms: ${errorMessage(e)}`));
    return settled.flatMap((s) => (s.status === 'fulfilled' ? s.value : []));
  }

  /** true: the room was closed; false: it was already gone. */
  async close(target: RoomTarget, now: Date): Promise<boolean> {
    await this.stopRecording(target);
    const room = roomNameOf(target);
    return (await this.rooms.of(room)).close(room, now);
  }

  /** Only LiveKit records: one that ran before its room came to Agora is stopped there. */
  private async stopRecording(target: RoomTarget): Promise<void> {
    const egressId = await this.recordings.runningEgress(target);
    if (!egressId) return;
    try {
      const method = 'livekit.Egress/StopEgress';
      const body = { egress_id: egressId };
      const grant = { roomRecord: true };
      const room = roomNameOf(target);
      await this.livekit.call({ method, body, grant, room }, ignoredAnswer);
    } catch (e) {
      if (e instanceof LivekitError && e.code === 'not_found') return;
      throw e;
    }
  }
}
