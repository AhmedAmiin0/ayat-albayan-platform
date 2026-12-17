import { MUSHAF_SET } from '@ab/shared/mushaf';
import type { MushafKeys } from './mushaf-pages.types';

// The set hash is in the key, so a new text set never reads a page cached from the old one.
export const mushafKeys: MushafKeys = {
  pages: () => ['mushaf', MUSHAF_SET, 'page'],
  page: (page) => ['mushaf', MUSHAF_SET, 'page', page],
  font: () => ['mushaf', MUSHAF_SET, 'font'],
};
