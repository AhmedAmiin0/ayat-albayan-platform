import { Test } from '@nestjs/testing';
import { bootWith } from '@/common/auth/auth.fakes';
import type { AuthUser } from '@/common/auth/verify-token';
import { messagingRoot } from '@/common/infra/test-root';
import { StorageService } from '@/common/storage/storage.service';
import { PortalScopes } from '@/modules/people/portal';
import { TeachersRepo } from '@/modules/people/teachers';
import { LessonResourcesModule } from '@/modules/teaching/student-recordings/lesson-resources/lesson-resources.module';
import { LessonResourcesRepo } from '@/modules/teaching/student-recordings/lesson-resources/lesson-resources.repo';
import {
  GUARDIAN,
  OTHER_GUARDIAN,
  OTHER_TEACHER,
  repoFake,
  scopesFake,
  storageFake,
  TEACHER,
  teachersFake,
} from './lesson-resource.builder';

const USERS: Record<string, AuthUser> = {
  teacher: TEACHER,
  otherTeacher: OTHER_TEACHER,
  guardian: GUARDIAN,
  otherGuardian: OTHER_GUARDIAN,
  admin: { id: 'admin-1', email: null, role: 'admin' },
};
type Who = keyof typeof USERS;

interface Call {
  method: 'GET' | 'POST' | 'DELETE';
  url: string;
  who: Who;
  body?: object;
}

/** The lesson resources module over HTTP; the repo, store, teachers and scope are fakes. */
export async function resourcesApp() {
  const repo = repoFake();
  const storage = storageFake();
  const overrides: [unknown, unknown][] = [
    [LessonResourcesRepo, repo],
    [StorageService, storage],
    [TeachersRepo, teachersFake()],
    [PortalScopes, scopesFake()],
  ];
  const builder = overrides.reduce(
    (b, [token, value]) => b.overrideProvider(token).useValue(value),
    Test.createTestingModule({ imports: [messagingRoot(LessonResourcesModule)] }),
  );
  const app = await bootWith(builder, USERS);
  const call = (input: Call) =>
    app.inject({
      method: input.method,
      url: input.url,
      headers: { authorization: `Bearer ${input.who}` },
      ...(input.body ? { payload: input.body } : {}),
    });
  return { app, call, repo, storage };
}
