import { describe, expect, it, vi } from 'vitest';
import type { StorageService } from '@/common/storage/storage.service';
import type { ListPage, ObjectPage } from '@/common/storage/store/object-store';
import type { ManyPaths } from '@/common/storage/store/routing';
import { PriceListPdfCacheCleanup } from '@/modules/finance/pricing/list-pdf/cache/cache-cleanup';

const NOW = new Date('2026-12-31T00:00:00.000Z');
const OLD = '2026-11-01T00:00:00.000Z';
const NEW = '2026-12-30T00:00:00.000Z';
const obj = (name: string, modifiedAt: string) => ({
  key: `price-lists/cache/${name}`,
  modifiedAt,
});

function harness(pages: ObjectPage[]) {
  const listPage = vi.fn(async (input: ListPage) => pages[Number(input.after ?? 0)] ?? pages[0]);
  const removeMany = vi.fn(async (_input: ManyPaths) => undefined);
  const storedPathFor = vi.fn((path: string) => `minio:${path}`);
  const storage = { listPage, removeMany, storedPathFor } as unknown as StorageService;
  return { cleanup: new PriceListPdfCacheCleanup(storage), listPage, removeMany };
}

describe('PriceListPdfCacheCleanup.purge', () => {
  it('reads the cache folder page by page and removes only objects older than 30 days', async () => {
    const h = harness([
      { objects: [obj('a.pdf', OLD), obj('b.pdf', NEW)], next: '1' },
      { objects: [obj('c.pdf', OLD)], next: null },
    ]);
    expect(await h.cleanup.purge(NOW)).toBe(2);
    expect(h.listPage).toHaveBeenCalledTimes(2);
    expect(h.listPage.mock.calls.map(([i]) => i)).toEqual([
      { bucket: 'wa-media', prefix: 'price-lists/cache/', limit: 100, after: null },
      { bucket: 'wa-media', prefix: 'price-lists/cache/', limit: 100, after: '1' },
    ]);
    expect(h.removeMany).toHaveBeenCalledWith({
      bucket: 'wa-media',
      paths: ['minio:price-lists/cache/a.pdf', 'minio:price-lists/cache/c.pdf'],
    });
  });

  it('nothing old: nothing removed, and a second run finds the same', async () => {
    const h = harness([{ objects: [obj('b.pdf', NEW)], next: null }]);
    expect(await h.cleanup.purge(NOW)).toBe(0);
    expect(await h.cleanup.purge(NOW)).toBe(0);
    expect(h.removeMany).not.toHaveBeenCalled();
  });

  it('removes in batches no larger than a page', async () => {
    const many = Array.from({ length: 150 }, (_, i) => obj(`${i}.pdf`, OLD));
    const h = harness([
      { objects: many.slice(0, 100), next: '1' },
      { objects: many.slice(100), next: null },
    ]);
    expect(await h.cleanup.purge(NOW)).toBe(150);
    expect(h.removeMany.mock.calls.map(([i]) => i.paths.length)).toEqual([100, 50]);
  });
});
