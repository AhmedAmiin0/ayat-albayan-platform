import type { BookPages, TypedBookText } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { PageSigner, refused } from '@/modules/teaching/student-recordings/lesson-books/room';
import {
  BookTextsRepo,
  openTypedBook,
  readyBook,
} from '@/modules/teaching/student-recordings/lesson-books/store';
import type { MeetingPagesCall, MeetingTextCall } from './meeting-books.types';
import { MeetingGate } from './meeting-gate';

/** A book's pages and text to anyone in the meeting's room: 403 book_pages_refused otherwise. */
@Injectable()
export class MeetingPagesService {
  constructor(
    private readonly gate: MeetingGate,
    private readonly signer: PageSigner,
    private readonly texts: BookTextsRepo,
  ) {}

  async pages(call: MeetingPagesCall, now = new Date()): Promise<BookPages> {
    const book = readyBook(await this.rowOf(call, now));
    if (!book) throw refused();
    return this.signer.sign(book, { from: call.body.from, to: call.body.to, now });
  }

  async text(call: MeetingTextCall, now = new Date()): Promise<TypedBookText> {
    const typed = openTypedBook(await this.rowOf(call, now));
    const book = typed && (await this.texts.text(typed.id, typed.version));
    if (!typed || !book) throw refused();
    return { book_id: typed.id, version: typed.version, book };
  }

  private rowOf({ meetingId, bookId, body }: MeetingTextCall, now: Date) {
    return this.gate.bookOf({ meetingId, bookId, token: body.room_token, now });
  }
}
