import { queryOptions, useQuery, type UseQueryResult } from '@tanstack/react-query';
import type { MushafFontPort } from './mushaf-files.port';
import { loadMushafFont } from './mushaf-font';
import type { MushafFontQuery } from './mushaf-pages.types';
import { mushafKeys } from './mushaf.keys';

/** The font file is immutable (hashed path): once loaded it stays usable for the session. */
export const mushafFontQuery = (port: MushafFontPort): MushafFontQuery =>
  queryOptions({
    queryKey: mushafKeys.font(),
    queryFn: async () => {
      await loadMushafFont(port);
      return true as const;
    },
    staleTime: Infinity,
    gcTime: Infinity,
  });

/** The mushaf font made usable for drawing; the page waits for it before it is shown ready. */
export function useMushafFont(port: MushafFontPort): UseQueryResult<true> {
  return useQuery(mushafFontQuery(port));
}
