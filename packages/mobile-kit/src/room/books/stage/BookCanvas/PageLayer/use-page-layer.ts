import { usePageBands, usePagePointers, usePageRings } from '@ab/client-core/books';
import { palette } from '../../../../../theme';
import { RING_DASH } from '../../../look';
import type { PageLayerProps } from './PageLayer.types';

export function usePageLayer({ room, page }: PageLayerProps) {
  return {
    // The page image is always light, so its marks keep the light theme's colours in a dark room.
    color: palette.light,
    w: page.w,
    h: page.h,
    bands: usePageBands(room.store),
    rings: usePageRings(room.store).map((r) => ({
      ...r,
      dash: RING_DASH[r.k]?.map((d) => d * page.w),
    })),
    pointers: usePagePointers(room.store),
  };
}
