import { Module } from '@nestjs/common';
import { BookTextsRepo } from './book-texts.repo';
import { BooksRepo } from './books.repo';
import { BooksSettings } from './books.settings';

/** The lesson_books reads and writes and the library's settings, for its three features. */
@Module({
  providers: [BooksRepo, BookTextsRepo, BooksSettings],
  exports: [BooksRepo, BookTextsRepo, BooksSettings],
})
export class BooksStoreModule {}
