import type { LessonResourceList } from '@ab/shared';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { BUCKETS, SIGNED_URL_SECONDS } from '@/common/storage/storage.paths';
import { StorageService } from '@/common/storage/storage.service';
import { resourceView, storedPaths } from './lesson-resources.mapper';
import { LessonResourcesRepo } from './lesson-resources.repo';
import type { LessonResourceRow } from './lesson-resources.types';

/**
 * A lesson's live resources with short-lived signed links, for whoever the access gate let in.
 * The view holds ids, the teacher's title and the links only: no name, phone or storage path.
 */
@Injectable()
export class LessonResourceReads {
  private readonly log = new Logger(LessonResourceReads.name);

  constructor(
    @Inject(LessonResourcesRepo) private readonly repo: LessonResourcesRepo,
    @Inject(StorageService) private readonly storage: StorageService,
  ) {}

  async list(lessonId: string): Promise<LessonResourceList> {
    const rows = await this.repo.ofLesson(lessonId);
    const signed = await this.sign(rows);
    return { items: rows.map((row) => resourceView(row, signed)) };
  }

  /** One signing call per page; a storage failure leaves the links out (the list still loads). */
  async sign(rows: readonly LessonResourceRow[]): Promise<Map<string, string>> {
    const paths = storedPaths(rows);
    if (paths.length === 0) return new Map<string, string>();
    const sign = { bucket: BUCKETS.lessonResources, paths, seconds: SIGNED_URL_SECONDS.ui };
    return this.storage.signedDownloads(sign).catch((e: unknown) => {
      this.log.warn(`lesson resource signing failed: ${String(e)}`);
      return new Map<string, string>();
    });
  }
}
