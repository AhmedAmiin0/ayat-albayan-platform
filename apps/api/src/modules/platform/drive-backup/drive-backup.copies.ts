import { Inject, Injectable } from '@nestjs/common';
import { BUCKETS } from '@/common/storage/storage.paths';
import { ArchiveObjectsRepo } from './db/archive-objects.repo';
import { ArchiveReadsRepo } from './db/archive-reads.repo';

/** A key as MinIO knows it (a stored path without its «minio:» marker), and when the file came. */
interface AskedFile {
  key: string;
  added_at: string;
}

/** Which files of the staff papers have a copy on Google Drive, or may have one. */
@Injectable()
export class DriveBackupCopies {
  // @Inject(Class): the class is a value here (DI), not only a type (docs/31b §3.2).
  constructor(
    @Inject(ArchiveObjectsRepo) private readonly objects: ArchiveObjectsRepo,
    @Inject(ArchiveReadsRepo) private readonly archives: ArchiveReadsRepo,
  ) {}

  /**
   * The recorded ones, and those that were there when an archive nobody confirmed began. Whether
   * papers are copied today says nothing about either: what is on Drive stays there.
   */
  async ofPapers(files: readonly AskedFile[]): Promise<Set<string>> {
    if (files.length === 0) return new Set();
    const keys = files.map(({ key }) => key);
    const [recorded, began] = await Promise.all([
      this.objects.copied({ bucket: BUCKETS.staffPapers, keys }),
      this.unconfirmedSince(),
    ]);
    const possible = files.filter(({ added_at }) => Date.parse(added_at) < began);
    return new Set([...recorded, ...possible.map(({ key }) => key)]);
  }

  /** The start of that archive in epoch ms, 0 without one. */
  private async unconfirmedSince(): Promise<number> {
    const began = await this.archives.lastUnconfirmed();
    return began === null ? 0 : Date.parse(began);
  }
}
