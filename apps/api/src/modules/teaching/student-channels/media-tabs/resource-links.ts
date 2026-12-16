import { Inject, Injectable, Logger } from '@nestjs/common';
import { BUCKETS, SIGNED_URL_SECONDS } from '@/common/storage/storage.paths';
import { StorageService } from '@/common/storage/storage.service';

/** 1 h GET links to lesson resource files; a storage failure leaves the links out. */
@Injectable()
export class LessonResourceLinks {
  private readonly log = new Logger(LessonResourceLinks.name);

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
