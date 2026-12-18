import { Module } from '@nestjs/common';
import { BooksRepo } from './books.repo';
import { BooksSettings } from './books.settings';

/** The lesson_books reads and writes and the library's settings, for its three features. */
@Module({ providers: [BooksRepo, BooksSettings], exports: [BooksRepo, BooksSettings] })
export class BooksStoreModule {}
