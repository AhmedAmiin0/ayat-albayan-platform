import type { StorageService } from '@/common/storage/storage.service';
import type { PortalScopes } from '@/modules/people/portal';
import type { TeachersRepo } from '@/modules/people/teachers';
import { LessonResourceSigner } from '@/modules/teaching/student-recordings/lesson-resources';
import { LessonResourcesAccess } from '@/modules/teaching/student-recordings/lesson-resources/lesson-resources.access';
import { LessonResourceReads } from '@/modules/teaching/student-recordings/lesson-resources/lesson-resources.reads';
import type { LessonResourcesRepo } from '@/modules/teaching/student-recordings/lesson-resources/lesson-resources.repo';
import { LessonResourcesService } from '@/modules/teaching/student-recordings/lesson-resources/lesson-resources.service';
import { repoFake, scopesFake, storageFake, teachersFake } from './lesson-resource.builder';

/** The real access, reads and service over fakes of the repo, the store and the scopes. */
export function wiredResources() {
  const repo = repoFake();
  const storage = storageFake();
  const scopes = scopesFake();
  const store = storage as unknown as StorageService;
  const access = new LessonResourcesAccess(
    repo as unknown as LessonResourcesRepo,
    teachersFake() as unknown as TeachersRepo,
    scopes as unknown as PortalScopes,
  );
  const signer = new LessonResourceSigner(store);
  const reads = new LessonResourceReads(repo as unknown as LessonResourcesRepo, signer);
  const repoOf = repo as unknown as LessonResourcesRepo;
  const service = new LessonResourcesService(access, repoOf, reads, store);
  return { repo, storage, scopes, access, reads, service };
}
