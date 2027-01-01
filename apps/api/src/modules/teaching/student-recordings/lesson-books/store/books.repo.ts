import type { BookAssign, BookPatch, LessonRoomBookList } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { done, maybe, one, rows, type PgErrorMap } from '@/common/db/errors';
import { conflict, notFound } from '@/common/http/errors';
import { toLibraryBooks, toRoomBooks } from './books.mapper';
import type { BookRow, LibraryBook, NewBook, OwnPendingRow, RoomKinds } from './books.types';

const COLUMNS =
  'id, title, kind, status, failure_reason, page_count, version, audience, owner_teacher_id, enabled, created_at, updated_at, source_path, files_path, lesson_book_teachers(teacher_id)';
/** The library stays far below this (a few dozen books). */
const LIST_MAX = 500;
/** The sheet names at most this many of a person's own uploads still on their way. */
const OWN_PENDING_MAX = 5;

const pendingColumns = (db: Db) =>
  db.from('lesson_books').select('id, title, status, failure_reason');
type PendingUploads = ReturnType<typeof pendingColumns>;

const ASSIGN_ERRORS: PgErrorMap = {
  raised: {
    book_not_found: () => notFound('book_not_found'),
    book_is_own: () => conflict('book_is_own'),
  },
};

/** lesson_books and lesson_book_teachers (migrations 20261220000100, 20261220000130). */
@Injectable()
export class BooksRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async list(): Promise<BookRow[]> {
    const q = this.db.from('lesson_books').select(COLUMNS);
    return rows(await q.order('created_at', { ascending: false }).range(0, LIST_MAX - 1));
  }

  /** The academy's ready, switched-on books of these kinds, newest first; no teacher's own one. */
  async library(kinds: RoomKinds): Promise<LibraryBook[]> {
    const columns = 'id, title, kind, version, page_count, created_at, audience';
    const q = this.db.from('lesson_books').select(columns).eq('status', 'ready');
    const shared = q
      .eq('enabled', true)
      .neq('audience', 'owner')
      .in('kind', [...kinds]);
    const newest = shared.order('created_at', { ascending: false });
    return toLibraryBooks(rows(await newest.range(0, LIST_MAX - 1)));
  }

  async byId(id: string): Promise<BookRow | null> {
    return maybe(await this.db.from('lesson_books').select(COLUMNS).eq('id', id).maybeSingle());
  }

  /** A library upload starts «chosen» with no teacher yet; a teacher's own one is «owner». */
  async create(book: NewBook): Promise<BookRow> {
    const row = {
      id: book.id,
      title: book.title,
      version: book.version,
      source_path: book.sourcePath,
      audience: book.ownerTeacherId === null ? 'chosen' : 'owner',
      owner_teacher_id: book.ownerTeacherId,
      created_by: book.createdBy,
    };
    return one(await this.db.from('lesson_books').insert(row).select(COLUMNS).single());
  }

  async patch(id: string, values: BookPatch, now: Date): Promise<BookRow | null> {
    const update = { ...values, updated_at: now.toISOString() };
    const q = this.db.from('lesson_books').update(update).eq('id', id);
    return maybe(await q.select(COLUMNS).maybeSingle());
  }

  /** «uploaded»: into the render queue once; null when it is not waiting for its file. */
  async queueUploaded(id: string, now: Date): Promise<BookRow | null> {
    const at = now.toISOString();
    const q = this.db.from('lesson_books').update({ render_queued_at: at, updated_at: at });
    const only = q.eq('id', id).eq('status', 'processing').is('render_queued_at', null);
    return maybe(await only.select(COLUMNS).maybeSingle());
  }

  /** «uploaded» refused the stored file: failed with its reason, unless already queued or done. */
  async failWaiting(id: string, end: { reason: string; now: Date }): Promise<void> {
    const failed = { status: 'failed', failure_reason: end.reason };
    const update = { ...failed, updated_at: end.now.toISOString() };
    const q = this.db.from('lesson_books').update(update).eq('id', id).eq('status', 'processing');
    done(await q.is('render_queued_at', null));
  }

  /** «retry»: a failed book back to processing, queued again; null unless it was failed. */
  async requeueFailed(id: string, now: Date): Promise<BookRow | null> {
    const at = now.toISOString();
    const values = { status: 'processing', failure_reason: null, render_queued_at: at };
    const update = { ...values, render_claimed_at: null, updated_at: at };
    const q = this.db.from('lesson_books').update(update).eq('id', id).eq('status', 'failed');
    return maybe(await q.select(COLUMNS).maybeSingle());
  }

  async assign(id: string, body: BookAssign): Promise<void> {
    const args = { p_book: id, p_audience: body.audience, p_teachers: body.teacher_ids };
    done(await this.db.rpc('assign_lesson_book', args), ASSIGN_ERRORS);
  }

  /** Ready, enabled, of these kinds and open to this teacher (may_open_book), newest first. */
  async roomBooks(teacherId: string, kinds: RoomKinds): Promise<LessonRoomBookList> {
    const args = { p_teacher: teacherId, p_kinds: [...kinds] };
    return toRoomBooks(rows(await this.db.rpc('lesson_room_books_of', args)));
  }

  /**
   * This teacher's own uploads that reached the render queue and are not ready: processing, or
   * failed since `since`. A refused or abandoned upload was never queued (lesson_books_owner_idx).
   */
  async ownPending(teacherId: string, since: Date): Promise<OwnPendingRow[]> {
    const q = pendingColumns(this.db);
    return this.pending(q.eq('owner_teacher_id', teacherId).eq('audience', 'owner'), since);
  }

  /** The same of the library books this login added itself (lesson_books_created_by_idx). */
  async libraryPending(createdBy: string, since: Date): Promise<OwnPendingRow[]> {
    const q = pendingColumns(this.db);
    return this.pending(q.eq('created_by', createdBy).neq('audience', 'owner'), since);
  }

  private async pending(uploads: PendingUploads, since: Date): Promise<OwnPendingRow[]> {
    const failedSince = `and(status.eq.failed,updated_at.gte.${since.toISOString()})`;
    const open = uploads
      .not('render_queued_at', 'is', null)
      .or(`status.eq.processing,${failedSince}`);
    const newest = open.order('updated_at', { ascending: false });
    return rows(await newest.range(0, OWN_PENDING_MAX - 1));
  }

  async mayOpen(bookId: string, teacherId: string): Promise<boolean> {
    const res = await this.db.rpc('may_open_book', { p_book: bookId, p_teacher: teacherId });
    return maybe(res);
  }
}
