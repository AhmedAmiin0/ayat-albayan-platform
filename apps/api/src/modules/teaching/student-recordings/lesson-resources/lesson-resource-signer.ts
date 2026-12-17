import { Inject, Injectable, Logger, Module } from '@nestjs/common';
import { BUCKETS, SIGNED_URL_SECONDS } from '@/common/storage/storage.paths';
import { StorageService } from '@/common/storage/storage.service';

/**
 * 1 h GET links to lesson resource files, one signing call per page: the lesson's list and the
 * chat's saved media. A storage failure leaves the links out (the list still loads).
 */
@Injectable()
export class LessonResourceSigner {
  private readonly log = new Logger(LessonResourceSigner.name);

  constructor(@Inject(StorageService) private readonly storage: StorageService) {}

  async urls(paths: readonly string[]): Promise<Map<string, string>> {
    if (paths.length === 0) return new Map<string, string>();
    const sign = { bucket: BUCKETS.lessonResources, paths, seconds: SIGNED_URL_SECONDS.ui };
    return this.storage.signedDownloads(sign).catch((e: unknown) => {
      this.log.warn(`lesson resource signing failed: ${String(e)}`);
      return new Map<string, string>();
    });
  }
}

/** The signer alone, for the chat's media tabs; StorageService comes from a global module. */
@Module({ providers: [LessonResourceSigner], exports: [LessonResourceSigner] })
export class LessonResourceSignerModule {}
