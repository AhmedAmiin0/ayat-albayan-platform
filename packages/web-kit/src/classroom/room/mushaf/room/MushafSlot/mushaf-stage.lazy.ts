import { lazy } from 'react';

// The page, its tools and their texts load only when a page is shared (docs/73: the main
// bundle grows by 5 KB gzip at most).
export const LazyMushafStage = lazy(async () => {
  const { MushafStage } = await import('@ab/web-kit/classroom/room/mushaf/stage/MushafStage');
  return { default: MushafStage };
});
