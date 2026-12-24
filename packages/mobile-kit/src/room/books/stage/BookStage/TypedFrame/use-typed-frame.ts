import { useTypedPage } from '@ab/client-core/books';
import { useMushafFont } from '@ab/client-core/mushaf';
import { MUSHAF_FONT_FAMILY } from '@ab/shared/mushaf';
import type { TypedFrameProps } from './TypedFrame.types';

/** The typed page on screen, and the mushaf face once its font is loaded (the UI face until). */
export function useTypedFrame({ at, font }: TypedFrameProps) {
  const read = useTypedPage(at.access, { book: at.book, page: at.page });
  const loaded = useMushafFont(font).isSuccess;
  return {
    read,
    count: read.view?.count ?? null,
    face: loaded ? MUSHAF_FONT_FAMILY : undefined,
  };
}
