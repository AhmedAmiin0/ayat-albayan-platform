import { Inject, Injectable } from '@nestjs/common';
import { AgoraUsageRepo } from './agora-usage.repo';
import type { AgoraMonth, AgoraStay } from './agora-usage.types';

/** The hours used on Agora, counted from its own notifications (docs/81 §1). */
@Injectable()
export class AgoraUsage {
  constructor(@Inject(AgoraUsageRepo) private readonly repo: AgoraUsageRepo) {}

  /** Throws when it cannot be read: a caller must not take that for zero hours used. */
  read(): Promise<AgoraMonth> {
    return this.repo.month();
  }

  /** `at` is Agora's time of the join; a screen's number is no seat, so nothing is written. */
  joined(uid: number, at: string): Promise<void> {
    return this.repo.stampJoined(uid, at);
  }

  left(stay: AgoraStay): Promise<void> {
    return this.repo.addStay(stay);
  }
}
