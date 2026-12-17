import { Injectable } from '@nestjs/common';
import { StorageService } from '@/common/storage/storage.service';
import { isStaleCache } from './cache-age';
import { CACHE_BUCKET, CACHE_FOLDER } from './cache.paths';

/** One storage read and one delete call stay bounded however large the cache grows. */
const PAGE = 100;

const batchesOf = (paths: string[]): string[][] =>
  Array.from({ length: Math.ceil(paths.length / PAGE) }, (_, i) =>
    paths.slice(i * PAGE, (i + 1) * PAGE),
  );

/**
 * Removes cached price-list PDFs older than 30 days (docs/71 Part 4): a superseded version, FX day
 * or contact leaves its key unused forever. Deleting by age only is idempotent; a key still in use
 * is simply printed again on its next send.
 */
@Injectable()
export class PriceListPdfCacheCleanup {
  constructor(private readonly storage: StorageService) {}

  /** How many cached PDFs were removed. */
  async purge(now: Date): Promise<number> {
    const paths = (await this.staleKeys(now, null)).map((k) => this.storage.storedPathFor(k));
    const remove = (batch: string[]) =>
      this.storage.removeMany({ bucket: CACHE_BUCKET, paths: batch });
    await Promise.all(batchesOf(paths).map(remove));
    return paths.length;
  }

  /** Every page is read before anything is removed, so an offset cursor never skips a key. */
  private async staleKeys(now: Date, after: string | null): Promise<string[]> {
    const at = { bucket: CACHE_BUCKET, prefix: CACHE_FOLDER, limit: PAGE, after };
    const page = await this.storage.listPage(at);
    const here = page.objects.filter((o) => isStaleCache(o.modifiedAt, now)).map((o) => o.key);
    const rest = page.next === null ? [] : await this.staleKeys(now, page.next);
    return [...here, ...rest];
  }
}
