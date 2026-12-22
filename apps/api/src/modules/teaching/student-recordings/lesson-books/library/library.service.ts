import type {
  BookAssign,
  BookPatch,
  LessonBook,
  LessonBookList,
  TypedBookText,
} from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { conflict, notFound } from '@/common/http/errors';
import { BookRenderJob } from '@/modules/teaching/student-recordings/lesson-books/render';
import {
  BooksRepo,
  BookTextsRepo,
  toLessonBook,
  typedBookOf,
  type BookRow,
} from '@/modules/teaching/student-recordings/lesson-books/store';

const found = (row: BookRow | null): LessonBook => {
  if (!row) throw notFound('book_not_found');
  return toLessonBook(row);
};

/** The admin's lesson library (docs/74): list, assign, rename, switch and retry; never delete. */
@Injectable()
export class LibraryService {
  constructor(
    private readonly repo: BooksRepo,
    private readonly job: BookRenderJob,
    private readonly texts: BookTextsRepo,
  ) {}

  async list(): Promise<LessonBookList> {
    return { books: (await this.repo.list()).map(toLessonBook) };
  }

  /** 404 book_not_found, 409 book_is_own (a teacher's own book keeps its owner). */
  async assign(id: string, body: BookAssign): Promise<LessonBook> {
    await this.repo.assign(id, body);
    return found(await this.repo.byId(id));
  }

  async patch(id: string, body: BookPatch): Promise<LessonBook> {
    return found(await this.repo.patch(id, body, new Date()));
  }

  /**
   * A typed book's text at its current version, enabled or not (docs/74 Phase 2: the admin reads
   * it before switching it on). 404 book_not_found, 409 book_not_typed for a PDF book.
   */
  async text(id: string): Promise<TypedBookText> {
    const row = await this.repo.byId(id);
    found(row);
    const typed = row ? typedBookOf(row) : null;
    if (!typed) throw conflict('book_not_typed');
    const book = await this.texts.text(typed.id, typed.version);
    if (!book) throw notFound('book_text_not_found');
    return { book_id: typed.id, version: typed.version, book };
  }

  /** A failed book renders again under the same key; 409 book_not_failed for any other. */
  async retry(id: string): Promise<LessonBook> {
    const queued = await this.repo.requeueFailed(id, new Date());
    if (!queued) return this.notFailed(id);
    void this.job.kick();
    return toLessonBook(queued);
  }

  /** 404 for an unknown book, else 409. */
  private async notFailed(id: string): Promise<never> {
    found(await this.repo.byId(id));
    throw conflict('book_not_failed');
  }
}
