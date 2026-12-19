import { lessonCallPushDataSchema } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { CallSignal } from '@/common/push/dispatch/call-signal';
import { PushService } from '@/common/push/push.service';
import type { RingRow } from '@/modules/teaching/classroom/live/lesson-call/store/ring-row.schemas';
import {
  calleeOfRing,
  calleeOfSide,
  calleeProfiles,
  callerName,
  lessonLabel,
} from './lesson-call.rules';
import type { CallSide } from './lesson-call.types';

interface Ringing {
  side: CallSide;
  ring: RingRow;
  token: string;
  ringSeconds: number;
}

const idsOf = (ring: RingRow) => ({
  lessonId: ring.lesson_id,
  studentId: ring.student_id,
  ringId: ring.id,
});

/**
 * The lesson call's pushes (docs/79 §5), deduplicated per ring (`ring:<id>`): the call to every
 * login of the callee (PushService sends it data-only to the phones with the call screen and
 * visible to the rest; the token goes to the devices only), the cancel, and the missed notice.
 */
@Injectable()
export class LessonCallPush {
  constructor(
    @Inject(PushService) private readonly push: PushService,
    @Inject(CallSignal) private readonly signal: CallSignal,
  ) {}

  ring({ side, ring, token, ringSeconds }: Ringing): Promise<void> {
    const callee = calleeOfSide(side);
    const caller = callerName(callee);
    const ids = idsOf(ring);
    const device = lessonCallPushDataSchema.parse({
      kind: 'lesson_call',
      ...ids,
      direction: side.direction,
      callerName: caller,
      startsAt: side.lesson.starts_at,
      lessonLabel: lessonLabel(side.lesson),
      token,
      ringSeconds,
    });
    return this.push.notifyProfiles({
      kind: 'lesson_call',
      subject: `ring:${ring.id}`,
      vars: { caller },
      data: ids,
      deviceData: { ...device, ringSeconds: String(device.ringSeconds) },
      profileIds: calleeProfiles(callee),
    });
  }

  /** Stops every phone of the callee that still rings: once per ended ring. */
  cancel(ring: RingRow): Promise<void> {
    return this.signal.cancel({ ringId: ring.id, profileIds: calleeProfiles(calleeOfRing(ring)) });
  }

  /** The missed call: the callee keeps a notice in the bell (docs/79 §2). */
  missed(ring: RingRow): Promise<void> {
    const callee = calleeOfRing(ring);
    return this.push.notifyProfiles({
      kind: 'lesson_call_missed',
      subject: `ring:${ring.id}`,
      vars: { caller: callerName(callee) },
      data: idsOf(ring),
      profileIds: calleeProfiles(callee),
    });
  }
}
