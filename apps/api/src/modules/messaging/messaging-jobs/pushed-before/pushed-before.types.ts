import type { PushTarget } from '@/common/push/push.service';

/** A push that is due for a lesson; its subject names that lesson. */
export interface DuePush {
  lessonId: string;
  target: PushTarget;
}

/** Whether this login heard this push already, for a lesson this one took the place of. */
export type Heard = (due: DuePush, profileId: string) => boolean;
