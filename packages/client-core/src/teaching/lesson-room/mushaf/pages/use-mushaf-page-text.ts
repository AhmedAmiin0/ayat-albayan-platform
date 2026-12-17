import { useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import type { MushafPage } from '@ab/shared/mushaf';
import { useEffect } from 'react';
import { useMushafPage, type MushafStore } from '../store';
import { keepPagesAround } from './keep-pages-around';
import type { MushafFilesPort } from './mushaf-files.port';
import { mushafPageQuery } from './mushaf-page.query-options';

/**
 * The text of the page this viewer sees; each page change keeps only it and its neighbours in
 * the cache and fetches the neighbours ahead.
 */
export function useMushafPageText(
  mushaf: MushafStore,
  files: MushafFilesPort,
): UseQueryResult<MushafPage> {
  const client = useQueryClient();
  const page = useMushafPage(mushaf);
  useEffect(() => keepPagesAround(client, { files, page }), [client, files, page]);
  return useQuery(mushafPageQuery(files, page));
}
