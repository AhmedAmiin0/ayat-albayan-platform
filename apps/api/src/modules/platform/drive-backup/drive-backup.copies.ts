import { Inject, Injectable } from '@nestjs/common';
import type { Bucket } from '@/common/storage/storage.paths';
import { ArchiveObjectsRepo } from './db/archive-objects.repo';

/** Which files have a copy on Google Drive. */
@Injectable()
export class DriveBackupCopies {
  // @Inject(Class): the class is a value here (DI), not only a type (docs/31b §3.2).
  constructor(@Inject(ArchiveObjectsRepo) private readonly objects: ArchiveObjectsRepo) {}

  /** Keys as MinIO knows them (a stored path without its «minio:» marker). */
  async among(input: { bucket: Bucket; keys: readonly string[] }): Promise<Set<string>> {
    return input.keys.length === 0 ? new Set() : this.objects.copied(input);
  }
}
