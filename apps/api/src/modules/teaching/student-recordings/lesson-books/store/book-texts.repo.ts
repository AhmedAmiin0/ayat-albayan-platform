import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows } from '@/common/db/errors';
import {
  textKey,
  typedTextsOf,
  type BookTextRef,
  type TypedBook,
  type TypedTexts,
} from '@ab/shared';
import { toTypedBook } from './book-texts.mapper';

/** lesson_book_texts (migration 20261229000310): each typed book version's text. */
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
    const versions = [...new Set(refs.map((r) => r.version))];
    const q = this.db.from('lesson_book_texts').select('book_id, version, body').in('book_id', ids);
    const wanted = new Set(refs.map(textKey));
    return typedTextsOf(rows(await q.in('version', versions)), wanted);
  }
}
