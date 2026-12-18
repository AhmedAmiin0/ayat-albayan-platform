import {
  lessonBookPagesSchema,
  storedPageMarkSchema,
  type LessonBookPage,
  type LessonBookPages,
  type SignedBookPage,
  type StoredPageMark,
} from '@ab/shared';
import type { MarkedPageRow } from './book-pages.schemas';
import type { MarkedBook, MarkedGroup } from './book-pages.types';

const storedMark = (r: MarkedPageRow): StoredPageMark =>
  storedPageMarkSchema.parse(
    r.kind === 'highlight'
      ? { id: r.id, kind: r.kind, x: r.x, y: r.y, w: r.w, h: r.h, color: r.color }
      : { id: r.id, kind: r.kind, x: r.x, y: r.y, note: r.note },
  );

/** A mark's pages are signable only on the book's ready version the mark was put on. */
const bookOf = (r: MarkedPageRow): MarkedBook => {
  const b = r.lesson_books;
  const current = b.status === 'ready' && b.version === r.book_version;
  return {
    id: r.book_id,
    title: b.title,
    version: r.book_version,
    filesPath: current ? b.files_path : null,
    pageCount: b.page_count ?? 0,
  };
};

/** Stored rows → one group per book version, pages in the order first marked. */
export function groupMarked(list: readonly MarkedPageRow[]): MarkedGroup[] {
  const groups = new Map<string, MarkedGroup>();
  list.forEach((r) => {
    const key = `${r.book_id}|${r.book_version}`;
    const group = groups.get(key) ?? {
      book: bookOf(r),
      pages: new Map<number, StoredPageMark[]>(),
    };
    group.pages.set(r.page, [...(group.pages.get(r.page) ?? []), storedMark(r)]);
    groups.set(key, group);
  });
  return [...groups.values()];
}

const byTitleThenPage = (a: LessonBookPage, b: LessonBookPage): number =>
  a.title.localeCompare(b.title, 'ar') || a.book_id.localeCompare(b.book_id) || a.page - b.page;

const pagesOf = (group: MarkedGroup, signed: readonly SignedBookPage[]): LessonBookPage[] =>
  signed.map((s) => ({
    book_id: group.book.id,
    title: group.book.title,
    page: s.page,
    version: group.book.version,
    url: s.url,
    w: s.w,
    h: s.h,
    marks: group.pages.get(s.page) ?? [],
  }));

/** Each group's signed pages → the later view's list, by book title then page. */
export function toLessonBookPages(
  signed: readonly { group: MarkedGroup; pages: readonly SignedBookPage[] }[],
  expiresAt: string,
): LessonBookPages {
  const pages = signed.flatMap((s) => pagesOf(s.group, s.pages)).toSorted(byTitleThenPage);
  return lessonBookPagesSchema.parse({ pages, expires_at: expiresAt });
}
