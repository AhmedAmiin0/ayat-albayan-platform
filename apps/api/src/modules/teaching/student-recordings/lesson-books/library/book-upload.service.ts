import type { BookUploadTicket, LessonBook } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { can } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import { badRequest, forbidden, notFound } from '@/common/http/errors';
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
import type { BookCall, UploadCall } from './library.types';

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

  /** `own`: a teacher's book only it sees (books.upload_own); else the library's, unassigned. */
  async start(call: UploadCall & { own: boolean }): Promise<BookUploadTicket> {
    const ownerTeacherId = call.own ? await this.ownTeacher(call.user) : null;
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
    await this.files.verify(book.source_path ?? failNoFile());
    const queued = await this.repo.queueUploaded(book.id, new Date());
    if (queued) void this.job.kick();
    return queued ?? book;
  }

  private async ownTeacher(user: AuthUser): Promise<string> {
    return (await this.teachers.idByProfile(user.id)) ?? fail403NoTeacher();
  }
}

const fail404 = (): never => {
  throw notFound('book_not_found');
};
const failNoFile = (): never => {
  throw badRequest('book_not_uploaded');
};
const fail403NoTeacher = (): never => {
  throw forbidden('not_a_teacher');
};
