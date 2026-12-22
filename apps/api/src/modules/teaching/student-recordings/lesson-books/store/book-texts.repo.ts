import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows } from '@/common/db/errors';
import { textKey, toTypedBook, toTypedTexts } from './book-texts.mapper';
import type { BookTextRef, TypedTexts } from './books.types';
import type { TypedBook } from '@ab/shared';

/** lesson_book_texts (migration 20261229000200): each typed book version's text. */
@Injectable()
export class BookTextsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async text(bookId: string, version: string): Promise<TypedBook | null> {
    const q = this.db.from('lesson_book_texts').select('body').eq('book_id', bookId);
    const row = maybe(await q.eq('version', version).maybeSingle());
    return row === null ? null : toTypedBook(row.body);
  }

  /** The texts the refs name, one query for all of them; a version not stored is left out. */
  async texts(refs: readonly BookTextRef[]): Promise<TypedTexts> {
    if (refs.length === 0) return new Map();
    const ids = [...new Set(refs.map((r) => r.bookId))];
    const q = this.db.from('lesson_book_texts').select('book_id, version, body');
    const wanted = new Set(refs.map(textKey));
    return toTypedTexts(rows(await q.in('book_id', ids)), wanted);
  }
}
