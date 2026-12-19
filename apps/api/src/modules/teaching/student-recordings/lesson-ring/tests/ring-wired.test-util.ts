import { Test } from '@nestjs/testing';
import { PushService } from '@/common/push/push.service';
import { PortalScopes } from '@/modules/people/portal';
import { TeachersRepo } from '@/modules/people/teachers';
import { LessonRingAccess } from '@/modules/teaching/student-recordings/lesson-ring/lesson-ring.access';
import { LessonRingRepo } from '@/modules/teaching/student-recordings/lesson-ring/lesson-ring.repo';
import { LessonRingService } from '@/modules/teaching/student-recordings/lesson-ring/lesson-ring.service';
import { LessonRingSettings } from '@/modules/teaching/student-recordings/lesson-ring/lesson-ring.settings';
import type {
  RingLesson,
  RingSwitches,
} from '@/modules/teaching/student-recordings/lesson-ring/lesson-ring.types';
import { pushFake, repoFake, scopesFake, settingsFake, teachersFake } from './lesson-ring.fakes';

interface Wiring {
  lesson?: RingLesson;
  switches?: Partial<RingSwitches>;
}

/** The real service and gate over fakes of the repo, the push, the settings and the logins. */
export async function wiredRing(wiring: Wiring = {}) {
  const repo = repoFake(wiring.lesson);
  const push = pushFake();
  const mod = await Test.createTestingModule({
    providers: [
      LessonRingService,
      LessonRingAccess,
      { provide: LessonRingRepo, useValue: repo },
      { provide: LessonRingSettings, useValue: settingsFake(wiring.switches) },
      { provide: PushService, useValue: push },
      { provide: TeachersRepo, useValue: teachersFake() },
      { provide: PortalScopes, useValue: scopesFake() },
    ],
  }).compile();
  return { service: mod.get(LessonRingService), repo, push };
}
