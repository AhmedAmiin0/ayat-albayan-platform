import type { LessonResourceList } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { LessonResourceSigner } from './lesson-resource-signer';
import { resourceView, storedPaths } from './lesson-resources.mapper';
import { LessonResourcesRepo } from './lesson-resources.repo';
import type { LessonResourceRow } from './lesson-resources.types';

/**
 * A lesson's live resources with short-lived signed links, for whoever the access gate let in.
 * The view holds ids, the teacher's title and the links only: no name, phone or storage path.
 */
@Injectable()
export class LessonResourceReads {
  constructor(
    @Inject(LessonResourcesRepo) private readonly repo: LessonResourcesRepo,
    @Inject(LessonResourceSigner) private readonly signer: LessonResourceSigner,
  ) {}

  async list(lessonId: string): Promise<LessonResourceList> {
    const rows = await this.repo.ofLesson(lessonId);
    const signed = await this.sign(rows);
    return { items: rows.map((row) => resourceView(row, signed)) };
  }

  sign(rows: readonly LessonResourceRow[]): Promise<Map<string, string>> {
    return this.signer.urls(storedPaths(rows));
  }
}
