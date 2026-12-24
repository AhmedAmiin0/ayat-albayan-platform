import { Inject, Injectable, Logger } from '@nestjs/common';
import { BUCKETS, type Bucket } from '@/common/storage/storage.paths';
import { DriveBackupSettings } from './drive-backup.settings';

/**
 * The buckets a night copies (docs/45 §5). Recordings never (REC-4): one deleted by an admin or by
 * retention must not live on in a Drive archive. Staff papers only while the academy asks for it
 * (docs/81 §2): a paper deleted later stays in the archives, so without a clear yes they stay out.
 */
@Injectable()
export class DriveBackupBuckets {
  private readonly log = new Logger(DriveBackupBuckets.name);

  // @Inject(Class): the class is a value here (DI), not only a type (docs/31b §3.2).
  constructor(@Inject(DriveBackupSettings) private readonly settings: DriveBackupSettings) {}

  async tonight(): Promise<Bucket[]> {
    const copied: Partial<Record<Bucket, boolean>> = {
      [BUCKETS.recordings]: false,
      [BUCKETS.staffPapers]: await this.papersAskedFor(),
    };
    return Object.values(BUCKETS).filter((bucket) => copied[bucket] ?? true);
  }

  private papersAskedFor(): Promise<boolean> {
    return this.settings.read().then(
      ({ hr_papers_backup }) => hr_papers_backup,
      (e: unknown) => {
        this.log.warn(`staff papers left out, setting not read: ${String(e)}`);
        return false;
      },
    );
  }
}
