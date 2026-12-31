import type { BookUploadTicket, LessonBook } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { can } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import { forbidden, httpError, notFound } from '@/common/http/errors';
import { ar } from '@/common/infra/i18n/server-text';
import { TeachersRepo } from '@/modules/people/teachers';
import { BookRenderJob } from '@/modules/teaching/student-recordings/lesson-books/render';
import {
  BooksRepo,
  sourceKey,
  toLessonBook,
  type BookRow,
} from '@/modules/teaching/student-recordings/lesson-books/store';
import { BookUploadFiles } from './book-upload.files';
import { awaitsFile, mayMarkUploaded } from './library.rules';
import { fileRefusal, type FileRefusal } from './library.schemas';
import type { BookCall, UploadCall } from './library.types';

const REFUSED = z
  .record(fileRefusal, z.object({ status: z.int(), code: z.string() }))
  .readonly()
  .decode({
    missing: { status: 400, code: 'book_not_uploaded' },
    tooLarge: { status: 413, code: 'book_too_large' },
    notPdf: { status: 400, code: 'book_not_pdf' },
  });

/**
 * docs/74 «PDF to pages»: a new book row with a signed PUT for <id>/<version>/source.pdf, then
 * «uploaded», which checks the stored bytes and queues books.render.
 */
@Injectable()
export class BookUploadService {
  constructor(
    private readonly repo: BooksRepo,
    private readonly teachers: TeachersRepo,
    private readonly files: BookUploadFiles,
    private readonly job: BookRenderJob,
  ) {}

  /** `own`: from the room (ownerOf); else a library book, unassigned. */
  async start(call: UploadCall & { own: boolean }): Promise<BookUploadTicket> {
    const ownerTeacherId = call.own ? await this.ownerOf(call.user) : null;
    const id = randomUUID();
    const { title, version, size } = call.body;
    const upload = await this.files.sign({ key: sourceKey(id, version), size });
    const sourcePath = upload.path;
    const book = { id, title, version, sourcePath, ownerTeacherId, createdBy: call.user.id };
    return { book: toLessonBook(await this.repo.create(book)), upload };
  }

  /** 404 book_not_found, 403 not_book_owner; a book no longer waiting answers as it is. */
  async uploaded(call: BookCall): Promise<LessonBook> {
    const book = await this.markable(call);
    return toLessonBook(awaitsFile(book) ? await this.queue(book) : book);
  }

  private async markable(call: BookCall): Promise<BookRow> {
    const book = (await this.repo.byId(call.id)) ?? fail404();
    const manage = can(call.user, 'books.manage');
    const teacherId = manage ? null : await this.teachers.idByProfile(call.user.id);
    if (!mayMarkUploaded({ manage, teacherId, book })) throw forbidden('not_book_owner');
    return book;
  }

  /** The stored bytes checked, then into the render queue once; the job is kicked. */
  private async queue(book: BookRow): Promise<BookRow> {
    const refusal = await this.files.refusal(book.source_path);
    if (refusal) return this.refuse(book, refusal);
    const queued = await this.repo.queueUploaded(book.id, new Date());
    if (queued) void this.job.kick();
    return queued ?? book;
  }

  /** A refused file ends its book failed (never a «processing» row with no file), then the 4xx. */
  private async refuse(book: BookRow, refusal: FileRefusal): Promise<never> {
    const reason = ar.bookApi.failure[refusal];
    await this.repo.failWaiting(book.id, { reason, now: new Date() });
    throw httpError(REFUSED[refusal].status, REFUSED[refusal].code);
  }

  /**
   * Whose book a room upload is: the teacher's, which only they see; for who runs the library
   * (books.manage) without a teacher record nobody's, a library book. 403 not_a_teacher for others.
   */
  private async ownerOf(user: AuthUser): Promise<string | null> {
    const teacherId = await this.teachers.idByProfile(user.id);
    if (teacherId === null && !can(user, 'books.manage')) throw forbidden('not_a_teacher');
    return teacherId;
  }
}

const fail404 = (): never => {
  throw notFound('book_not_found');
};
