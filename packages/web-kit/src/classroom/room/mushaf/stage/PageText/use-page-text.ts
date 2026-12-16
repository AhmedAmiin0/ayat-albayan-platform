import { pageSections } from '@ab/web-kit/classroom/room/mushaf/stage/page-sections';
import { useRenderMeasure } from '@ab/web-kit/classroom/room/mushaf/stage/use-render-measure';
import type { PageTextProps } from './PageText.types';

/** Mounted once per page (keyed by its number), so each page is measured on its own. */
export function usePageText({ page }: PageTextProps) {
  useRenderMeasure();
  return { sections: pageSections(page) };
}
