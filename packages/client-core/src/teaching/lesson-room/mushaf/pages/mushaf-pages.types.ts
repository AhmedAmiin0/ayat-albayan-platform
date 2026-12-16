import type { MushafPage } from '@ab/shared';
import type { DataTag, UseQueryOptions } from '@tanstack/react-query';

export type MushafPagesKey = readonly ['mushaf', string, 'page'];
export type MushafPageKey = readonly ['mushaf', string, 'page', number];

export interface MushafKeys {
  /** Every cached page of this text set. */
  pages: () => MushafPagesKey;
  page: (page: number) => MushafPageKey;
}

/** The options of one page's query, for useQuery and the cache alike. */
export type MushafPageQuery = UseQueryOptions<MushafPage, Error, MushafPage, MushafPageKey> & {
  queryKey: DataTag<MushafPageKey, MushafPage, Error>;
};
