import type { MushafPage } from '@ab/shared/mushaf';
import type { DataTag, UseQueryOptions } from '@tanstack/react-query';

export type MushafPagesKey = readonly ['mushaf', string, 'page'];
export type MushafPageKey = readonly ['mushaf', string, 'page', number];
export type MushafFontKey = readonly ['mushaf', string, 'font'];

export interface MushafKeys {
  /** Every cached page of this text set. */
  pages: () => MushafPagesKey;
  page: (page: number) => MushafPageKey;
  /** The font of this text set, loaded once (true when usable). */
  font: () => MushafFontKey;
}

/** The options of one page's query, for useQuery and the cache alike. */
export type MushafPageQuery = UseQueryOptions<MushafPage, Error, MushafPage, MushafPageKey> & {
  queryKey: DataTag<MushafPageKey, MushafPage, Error>;
};

/** The font's query: `true` once the face is usable for drawing. */
export type MushafFontQuery = UseQueryOptions<true, Error, true, MushafFontKey> & {
  queryKey: DataTag<MushafFontKey, true, Error>;
};
