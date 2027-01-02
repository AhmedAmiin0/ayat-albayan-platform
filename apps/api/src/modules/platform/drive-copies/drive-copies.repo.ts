import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows } from '@/common/db/errors';
import type { Bucket } from '@/common/storage/storage.paths';

/** Reads of what the Drive backup wrote down, with the service role. */
@Injectable()
export class DriveCopiesRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /**
   * The keys that are on Drive, in any folder: the account may have changed since. A row is written
   * only once its part's upload is confirmed, so it needs no look at the archive.
   */
  async recorded(input: { bucket: Bucket; keys: readonly string[] }): Promise<Set<string>> {
    const objects = this.db.from('drive_backup_objects').select('key');
    const res = await objects.eq('bucket', input.bucket).in('key', [...input.keys]);
    return new Set(rows(res).map((row) => row.key));
  }

  /**
   * When the last archive with staff papers began that is not `done`: what it holds is written
   * down nowhere, because drive_backup_objects gets its rows with a confirmed part. However it
   * ended, its file may be on Drive: the answer that said so may have been lost.
   */
  async lastUnconfirmed(): Promise<string | null> {
    const res = await this.db
      .from('drive_backup_archives')
      .select('started_at')
      .eq('with_staff_papers', true)
      .neq('status', 'done')
      .order('started_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    return maybe(res)?.started_at ?? null;
  }
}
