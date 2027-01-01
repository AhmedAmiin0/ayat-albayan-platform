import { Inject, Injectable } from '@nestjs/common';
import {
  CLASSROOM_CLOUD_CONFIG,
  CLASSROOM_CONFIG,
  classroomConfigOf,
  notConfigured,
  type ClassroomConfigSource,
} from '@/modules/teaching/classroom';
import { joinOfToken } from './room-token';

/** Reads a room's join token whichever of our LiveKit servers signed it (docs/80 §2). */
@Injectable()
export class RoomTokens {
  constructor(
    @Inject(CLASSROOM_CONFIG) private readonly local: ClassroomConfigSource,
    @Inject(CLASSROOM_CLOUD_CONFIG) private readonly cloud: ClassroomConfigSource,
  ) {}

  /** null for a token of neither server; 503 classroom_not_configured without LIVEKIT_*. */
  joinOf(token: string, now: Date): ReturnType<typeof joinOfToken> {
    const local = classroomConfigOf(this.local);
    if (!local) throw notConfigured();
    const cloud = classroomConfigOf(this.cloud);
    return joinOfToken(local, token, now) ?? (cloud && joinOfToken(cloud, token, now));
  }
}
