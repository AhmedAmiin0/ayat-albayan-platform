import { MUSHAF_SET, mushafPagePath } from '@ab/shared/mushaf';
import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { aPageFile, fakeMushafFiles } from '../../testing/mushaf-files.fake';
import { keepPagesAround } from '../keep-pages-around';
import { MUSHAF_PAGE_GC_MS, mushafPageQuery } from '../mushaf-page.query-options';
import { mushafKeys } from '../mushaf.keys';

const cachedPages = (client: QueryClient) =>
  client
    .getQueryCache()
    .findAll({ queryKey: mushafKeys.pages() })
    .map((q) => q.queryKey[3])
    .toSorted();

describe('mushaf page query', () => {
  it('keys pages by the text set and never goes stale', () => {
    const { files } = fakeMushafFiles();
    const options = mushafPageQuery(files, 5);
    expect(options.queryKey).toEqual(['mushaf', MUSHAF_SET, 'page', 5]);
    expect(options.staleTime).toBe(Infinity);
    expect(options.gcTime).toBe(MUSHAF_PAGE_GC_MS);
  });

  it('stays off a phone disk cache: only the open page and its neighbours live, in memory', () => {
    const { files } = fakeMushafFiles();
    expect(mushafPageQuery(files, 5).meta).toEqual({ noPersist: true });
  });

  it('reads the page file and parses it', async () => {
    const { files, reads } = fakeMushafFiles();
    const client = new QueryClient();
    await expect(client.query(mushafPageQuery(files, 5))).resolves.toEqual(aPageFile(5));
    expect(reads).toEqual([mushafPagePath(5)]);
  });

  it('rejects a file that is not a page', async () => {
    const { files } = fakeMushafFiles(() => ({ v: 2 }));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    await expect(client.query(mushafPageQuery(files, 5))).rejects.toThrow();
  });

  it('keeps only the open page and its neighbours, fetching them ahead', async () => {
    const { files, reads } = fakeMushafFiles();
    const client = new QueryClient();
    keepPagesAround(client, { files, page: 10 });
    await Promise.resolve();
    expect(cachedPages(client)).toEqual([10, 11, 9]);
    keepPagesAround(client, { files, page: 12 });
    expect(cachedPages(client)).toEqual([11, 12, 13]);
    expect(reads).toHaveLength(5);
  });

  it('keeps the first page and the one after at the edge', () => {
    const { files } = fakeMushafFiles();
    const client = new QueryClient();
    keepPagesAround(client, { files, page: 1 });
    expect(cachedPages(client)).toEqual([1, 2]);
  });
});
