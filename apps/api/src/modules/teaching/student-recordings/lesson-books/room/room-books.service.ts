import type { BookPages, LessonRoomBookList } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { forbidden, notFound } from '@/common/http/errors';
import { ar } from '@/common/infra/i18n/server-text';
import { TeachersRepo } from '@/modules/people/teachers';
import { ClassroomRepo } from '@/modules/teaching/classroom';
import {
  BooksRepo,
  readyBook,
  type RoomKinds,
  toOwnPending,
} from '@/modules/teaching/student-recordings/lesson-books/store';
import { PageSigner } from './page-signer';
import { refused, RoomGate } from './room-gate';
import type { PagesCall, RoomListCall } from './room.types';

const PDF_ONLY: RoomKinds = ['pdf'];
const WITH_TYPED: RoomKinds = ['pdf', 'text'];
/** A failed own upload stays in the sheet this long, so the teacher reads why and tries again. */
const FAILED_SHOWN_MS = 30 * 60_000;

/** The room's book sheet: what the lesson's teacher may open now (docs/74 «In the room»). */
@Injectable()
export class RoomBooksService {
  constructor(
    private readonly books: BooksRepo,
    private readonly classroom: ClassroomRepo,
    private readonly teachers: TeachersRepo,
  ) {}

  /** 404 lesson_not_found; 403 not_lesson_teacher for anyone but the lesson's teacher. */
  async list(call: RoomListCall, now = new Date()): Promise<LessonRoomBookList> {
    const [lesson, teacherId] = await Promise.all([
      this.classroom.lesson(call.lessonId),
      this.teachers.idByProfile(call.user.id),
    ]);
    if (!lesson) throw notFound('lesson_not_found');
    if (teacherId !== lesson.teacher_id) throw forbidden('not_lesson_teacher');
    const since = new Date(now.getTime() - FAILED_SHOWN_MS);
    const [list, pending] = await Promise.all([
      this.books.roomBooks(lesson.teacher_id, call.typed ? WITH_TYPED : PDF_ONLY),
      this.books.ownPending(lesson.teacher_id, since),
    ]);
    return { ...list, own_pending: toOwnPending(pending, ar.bookApi.failure) };
  }
}

/**
 * A book's pages to a participant of the lesson's room (teacher, student, guardian alike), for a
 * book the lesson's teacher may open, while the room is open: 403 book_pages_refused otherwise.
 * A disabled or unready book is refused like one the teacher may not open.
 */
@Injectable()
export class BookPagesService {
  constructor(
    private readonly gate: RoomGate,
    private readonly books: BooksRepo,
    private readonly signer: PageSigner,
  ) {}

  async pages(call: PagesCall, now = new Date()): Promise<BookPages> {
    const token = call.body.room_token;
    const lesson = await this.gate.lessonOf({ lessonId: call.lessonId, token, now });
    const [open, row] = await Promise.all([
      this.books.mayOpen(call.bookId, lesson.teacher_id),
      this.books.byId(call.bookId),
    ]);
    const book = open && row ? readyBook(row) : null;
    if (!book) throw refused();
    return this.signer.sign(book, { from: call.body.from, to: call.body.to, now });
  }
}
