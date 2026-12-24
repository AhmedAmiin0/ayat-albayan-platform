import type { TypedBookText } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import {
  BooksRepo,
  BookTextsRepo,
  openTypedBook,
  type TypedBookRef,
} from '@/modules/teaching/student-recordings/lesson-books/store';
import { refused, RoomGate } from './room-gate';
import type { TextCall } from './room.types';

/**
 * A typed book's text to a participant of the lesson's room on the pages call's terms (docs/74
 * Phase 2): a ready, enabled typed book the lesson's teacher may open, while the room is open.
 * Anything else, a PDF book included, is 403 book_pages_refused.
 */
@Injectable()
export class RoomTextService {
  constructor(
    private readonly gate: RoomGate,
    private readonly books: BooksRepo,
    private readonly texts: BookTextsRepo,
  ) {}

  async text(call: TextCall, now = new Date()): Promise<TypedBookText> {
    const token = call.body.room_token;
    const lesson = await this.gate.lessonOf({ lessonId: call.lessonId, token, now });
    const [open, row] = await Promise.all([
      this.books.mayOpen(call.bookId, lesson.teacher_id),
      this.books.byId(call.bookId),
    ]);
    const typed = open && row ? openTypedBook(row) : null;
    if (!typed) throw refused();
    return this.textOf(typed);
  }

  private async textOf(typed: TypedBookRef): Promise<TypedBookText> {
    const book = await this.texts.text(typed.id, typed.version);
    if (!book) throw refused();
    return { book_id: typed.id, version: typed.version, book };
  }
}
