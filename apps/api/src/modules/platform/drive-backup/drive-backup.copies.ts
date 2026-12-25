import { Inject, Injectable } from '@nestjs/common';
import type { Bucket } from '@/common/storage/storage.paths';
import { ArchiveObjectsRepo } from './db/archive-objects.repo';
import { ArchiveReadsRepo } from './db/archive-reads.repo';
import { DriveBackupBuckets } from './drive-backup.buckets';

/** Keys as MinIO knows them (a stored path without its «minio:» marker), and when each came. */
interface AskedFiles {
  bucket: Bucket;
  files: readonly { key: string; added_at: string }[];
}

/** Which files have a copy on Google Drive, or may have one. */
@Injectable()
export class DriveBackupCopies {
  // @Inject(Class): the class is a value here (DI), not only a type (docs/31b §3.2).
  constructor(
    @Inject(ArchiveObjectsRepo) private readonly objects: ArchiveObjectsRepo,
    @Inject(ArchiveReadsRepo) private readonly archives: ArchiveReadsRepo,
    @Inject(DriveBackupBuckets) private readonly buckets: DriveBackupBuckets,
  ) {}

  /** The recorded ones, and those that were there when an archive nobody confirmed began. */
  async among({ bucket, files }: AskedFiles): Promise<Set<string>> {
    if (files.length === 0) return new Set();
    const keys = files.map(({ key }) => key);
    const [recorded, began] = await Promise.all([
      this.objects.copied({ bucket, keys }),
      this.unconfirmedSince(bucket),
    ]);
    const possible = files.filter(({ added_at }) => Date.parse(added_at) < began);
    return new Set([...recorded, ...possible.map(({ key }) => key)]);
  }

  /** The start of that archive in epoch ms, 0 without one or while the bucket is not copied. */
  private async unconfirmedSince(bucket: Bucket): Promise<number> {
    const isCopied = (await this.buckets.tonight()).includes(bucket);
    const began = isCopied ? await this.archives.lastUnconfirmed() : null;
    return began === null ? 0 : Date.parse(began);
  }
}
