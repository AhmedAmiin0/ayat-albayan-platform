import { pageSections, useMushafCanPoint } from '@ab/client-core/mushaf';
import { wordKey } from '@ab/shared';
import { useRenderMeasure } from '@ab/web-kit/classroom/room/mushaf/stage/use-render-measure';
import { useWordSlide } from '@ab/web-kit/classroom/room/slide';
import type { PageTextProps } from './PageText.types';

/**
 * Mounted once per page (keyed by its number), so each page is measured on its own. A slide over
 * its words goes to the pen; the page follows only who may mark, never a mark (docs/73).
 */
export function usePageText({ room, pen, page }: PageTextProps) {
  useRenderMeasure();
  const slide = useWordSlide({
    on: useMushafCanPoint(room.mushaf),
    page: page.p,
    attribute: 'data-key',
    slide: (word) => pen.slideWord(wordKey.parse(word)),
  });
  return { sections: pageSections(page), slide };
}
