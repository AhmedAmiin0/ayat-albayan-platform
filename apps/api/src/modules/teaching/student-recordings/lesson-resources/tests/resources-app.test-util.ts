import type { AuthUser } from '@/common/auth/verify-token';
import { httpApp } from '@/common/infra/test-root';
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

/** The lesson resources module over HTTP; the repo, store, teachers and scope are fakes. */
export async function resourcesApp() {
  const repo = repoFake();
  const storage = storageFake();
  const fakes: [unknown, unknown][] = [
    [LessonResourcesRepo, repo],
    [StorageService, storage],
    [TeachersRepo, teachersFake()],
    [PortalScopes, scopesFake()],
  ];
  const feature = LessonResourcesModule;
  const { app, call } = await httpApp({ feature, fakes, users: USERS });
  return { app, call, repo, storage };
}
