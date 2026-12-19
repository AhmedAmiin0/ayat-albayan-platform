import type { AcademySettings } from '@ab/settings';
import { vi } from 'vitest';
import type { CallSignal } from '@/common/push/dispatch/call-signal';
import type { PushService, PushTarget } from '@/common/push/push.service';
import { readerOf } from '@/common/settings/settings.fakes';
import { LessonCallPush } from '@/modules/teaching/classroom/live/lesson-call/lesson-call.push';
import { LessonCallService } from '@/modules/teaching/classroom/live/lesson-call/lesson-call.service';
import { LessonCallSettings } from '@/modules/teaching/classroom/live/lesson-call/lesson-call.settings';
import type { RoomPerson } from '@/modules/teaching/classroom/live/lesson-call/lesson-call.types';
import type { LessonCallRepo } from '@/modules/teaching/classroom/live/lesson-call/store/lesson-call.repo';
import type {
  DayRing,
  RingRow,
} from '@/modules/teaching/classroom/live/lesson-call/store/ring-row.schemas';
import { aRing } from './lesson-call.builder';

// Tests only: the lesson call's service over a fake repo, settings and push.

interface CallFakes {
  settings?: Partial<AcademySettings>;
  inside?: RoomPerson[];
  today?: DayRing[];
  inserted?: RingRow | Error;
}

const ON: Partial<AcademySettings> = { lesson_call_enabled: true };

export function fakePush() {
  const notifyProfiles = vi.fn(async (_t: PushTarget) => undefined);
  const cancel = vi.fn(async (_c: { ringId: string; profileIds: readonly string[] }) => undefined);
  const push = new LessonCallPush(
    { notifyProfiles } as unknown as PushService,
    { cancel } as unknown as CallSignal,
  );
  return { push, notifyProfiles, cancel };
}

export function fakeCall(o: CallFakes = {}) {
  const inserted = o.inserted ?? aRing().build();
  const repo = {
    inside: vi.fn(async () => o.inside ?? []),
    today: vi.fn(async () => o.today ?? []),
    insert: vi.fn(async () => {
      if (inserted instanceof Error) throw inserted;
      return inserted;
    }),
  };
  const pushes = fakePush();
  const service = new LessonCallService(
    repo as unknown as LessonCallRepo,
    readerOf(LessonCallSettings, { ...ON, ...o.settings }),
    pushes.push,
  );
  return { service, repo, ...pushes };
}

export const dayRing = (over: Partial<DayRing> = {}): DayRing => ({
  id: aRing().build().id,
  state: 'missed',
  created_at: '2026-10-05T16:01:00.000Z',
  ended_at: '2026-10-05T16:01:30.000Z',
  ...over,
});
