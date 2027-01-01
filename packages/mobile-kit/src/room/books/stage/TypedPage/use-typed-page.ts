import { sourceLine, type TypedPageRead } from '@ab/client-core/books';
import { t } from '../../../../lib/i18n/i18n';
import { type, useTheme } from '../../../../theme';
import { mushafNumber } from '../../../mushaf/look';
import type { TypedPageProps } from './TypedPage.types';

const T = t.bookRoom.typed;

/** The credit and source line, on the book's last page only. */
const sourceOf = ({ book, view }: TypedPageRead) =>
  book !== null && view?.last === true ? sourceLine(book, T, mushafNumber) : null;

/**
 * The typed page's lines: headings and numbers in the UI face, the verses in the mushaf face, a
 * line tall enough that every word is a 44 dp target, always right to left.
 */
export function useTypedPage({ read, face }: TypedPageProps) {
  const { color } = useTheme();
  return {
    loading: read.view === null && !read.failed,
    failed: read.failed,
    retry: read.retry,
    items: read.view?.items ?? [],
    source: sourceOf(read),
    note: { fontSize: type.size.sm, color: color.ink2, textAlign: 'center' as const },
    heading: { fontFamily: type.ui[700], fontSize: type.size.h4, color: color.ink },
    small: { fontSize: type.size.xs, color: color.ink2 },
    text: {
      fontFamily: face,
      fontSize: type.size.h3,
      lineHeight: type.lineHeight(type.size.h1),
      color: color.ink,
      writingDirection: 'rtl' as const,
    },
  };
}
