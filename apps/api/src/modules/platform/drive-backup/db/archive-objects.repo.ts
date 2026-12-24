import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { readAll } from '@/common/db/read-all';
import type { Bucket } from '@/common/storage/storage.paths';
import { versionId } from '@/modules/platform/drive-backup/plan/parts';
import type { FinishedArchive } from '@/modules/platform/drive-backup/run/backup-store.port';
import { fail } from './archive-row.schema';

const BATCH = 500;

/** drive_backup_objects with the service role: every version backed up (DriveBackupRepo's). */
@Injectable()
export class ArchiveObjectsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  private async page(folderId: string, range: { from: number; to: number }) {
    const { data, error } = await this.db
      .from('drive_backup_objects')
      .select('bucket, key, etag')
      .eq('folder_id', folderId)
      .order('bucket')
      .order('key')
      .order('etag')
      .range(range.from, range.to);
    if (error) throw fail('objects read', error);
    return { data, error: null };
  }

  /** Every version recorded for the folder, page by page (PostgREST caps an answer at 1000). */
  async covered(folderId: string): Promise<Set<string>> {
    const rows = await readAll((from, to) => this.page(folderId, { from, to }));
    return new Set(rows.map(versionId));
  }

  /**
   * The keys that are on Drive, in any folder: the account may have changed since. A row is written
   * only once its part's upload is confirmed, so it needs no look at the archive.
   */
  async copied(input: { bucket: Bucket; keys: readonly string[] }): Promise<Set<string>> {
    const { data, error } = await this.db
      .from('drive_backup_objects')
      .select('key')
      .eq('bucket', input.bucket)
      .in('key', [...input.keys]);
    if (error) throw fail('copies read', error);
    return new Set(data.map((row) => row.key));
  }

  /** The objects a part holds, in batches; a version already recorded keeps its first row. */
  async write(input: FinishedArchive): Promise<void> {
    const rows = input.entries.map((e) => ({
      folder_id: input.folderId,
      archive_id: input.id,
      bucket: e.bucket,
      key: e.key,
      etag: e.etag,
      size: e.size,
    }));
    for (let i = 0; i < rows.length; i += BATCH) {
      const { error } = await this.db
        .from('drive_backup_objects')
        .upsert(rows.slice(i, i + BATCH), { ignoreDuplicates: true });
      if (error) throw fail('objects write', error);
    }
  }
}
