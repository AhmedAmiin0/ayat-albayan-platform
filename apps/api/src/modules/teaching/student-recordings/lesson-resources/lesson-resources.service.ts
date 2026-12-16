import type {
  LessonResourceCreate,
  LessonResourceUpload,
  LessonResourceView,
  SignedUpload,
} from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { badRequest } from '@/common/http/errors';
import { orFallback } from '@/common/infra/errors';
import { BUCKETS, isPathOf, uploadName } from '@/common/storage/storage.paths';
import { StorageService } from '@/common/storage/storage.service';
import { matchesResourceUpload } from './lesson-resource-upload.check';
import { LessonResourcesAccess } from './lesson-resources.access';
import { insertRow, resourceView } from './lesson-resources.mapper';
import { LessonResourceReads } from './lesson-resources.reads';
import { LessonResourcesRepo } from './lesson-resources.repo';
import type { ResourceCall, TeacherCall } from './lesson-resources.types';

const BUCKET = BUCKETS.lessonResources;
type StoredCreate = Exclude<LessonResourceCreate, { kind: 'link' }>;

/**
 * The teacher's writes on the teacher's own lesson (docs/72 Part 7 item 5): a signed upload into
 * lesson-resources/{lesson_id}/{uuid}.{ext}, then the row (a link at once). The row's insert
 * enqueues lesson_resource.added in the same transaction (migration 20261218000300).
 */
@Injectable()
export class LessonResourcesService {
  constructor(
    @Inject(LessonResourcesAccess) private readonly access: LessonResourcesAccess,
    @Inject(LessonResourcesRepo) private readonly repo: LessonResourcesRepo,
    @Inject(LessonResourceReads) private readonly reads: LessonResourceReads,
    @Inject(StorageService) private readonly storage: StorageService,
  ) {}

  async uploadUrl(call: TeacherCall & { file: LessonResourceUpload }): Promise<SignedUpload> {
    const lesson = await this.access.teacher(call);
    const path = `${lesson.id}/${uploadName(call.file.mime)}`;
    const slot = { size: call.file.size, mime: call.file.mime };
    return this.storage.signedUpload({ bucket: BUCKET, path, file: slot });
  }

  /** 400 resource_path unless a file is in this lesson's folder and is the file described. */
  async create(call: TeacherCall & { body: LessonResourceCreate }): Promise<LessonResourceView> {
    const lesson = await this.access.teacher(call);
    const { body } = call;
    if (body.kind !== 'link') await this.verify(lesson.id, body);
    const row = await this.repo.insert(insertRow(body, { lesson, profileId: call.user.id }));
    return resourceView(row, await this.reads.sign([row]));
  }

  /** Soft delete; the object goes too (a kept path then signs nothing). A repeat is a no-op. */
  async remove(call: ResourceCall): Promise<void> {
    const row = await this.access.ownResource(call);
    if (row.deleted_at !== null) return;
    await this.repo.remove({ id: row.id, at: new Date().toISOString() });
    const path = row.storage_path;
    if (path === null) return;
    const removal = this.storage.remove({ bucket: BUCKET, path });
    await orFallback(removal, undefined, 'lesson resource object removal');
  }

  private async verify(lessonId: string, body: StoredCreate): Promise<void> {
    const inFolder = isPathOf(body.path, lessonId);
    const stored = inFolder ? await this.stored(body.path) : null;
    if (!matchesResourceUpload(body, stored)) throw badRequest('resource_path');
  }

  /** The object's size and type; a store failure counts as not there. */
  private stored(path: string) {
    return orFallback(this.storage.info({ bucket: BUCKET, path }), null, 'lesson resource info');
  }
}
