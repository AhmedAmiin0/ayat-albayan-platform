import { Inject, Injectable } from '@nestjs/common';
import type { LivekitEnv } from '@/config/env/env';
import {
  CLASSROOM_CLOUD_CONFIG,
  classroomConfigOf,
  type ClassroomConfigSource,
} from '@/modules/teaching/classroom/classroom.config';
import { RoomServerRepo } from './room-server.repo';
import type { RoomServer } from './room-servers.types';

/** LiveKit Cloud's settings, for the rooms that are on it. */
@Injectable()
export class RoomServerPins {
  constructor(
    @Inject(CLASSROOM_CLOUD_CONFIG) private readonly source: ClassroomConfigSource,
    @Inject(RoomServerRepo) private readonly repo: RoomServerRepo,
  ) {}

  /** null = LIVEKIT_CLOUD_* not set. */
  get cloud(): LivekitEnv | null {
    return classroomConfigOf(this.source);
  }

  /** The cloud settings when this room is there; null = the academy's own server. */
  async cloudOf(room: string | undefined): Promise<LivekitEnv | null> {
    const { cloud } = this;
    const pinned = cloud && room ? await this.repo.serverOf(room) : null;
    return pinned === 'cloud' ? cloud : null;
  }

  /**
   * The server a room is on now: our own for one never opened, and for one on LiveKit Cloud once
   * its keys are gone (its joins go there then).
   */
  async currentOf(room: string): Promise<RoomServer> {
    const stored = (await this.repo.serverOf(room)) ?? 'local';
    return stored === 'cloud' && !this.cloud ? 'local' : stored;
  }
}
