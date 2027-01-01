import type { LessonRoomBook, MeetingRoomBookList, OwnPendingBook } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { can } from '@/common/auth/permissions';
import { isAdmin } from '@/common/auth/roles';
import { forbidden, notFound } from '@/common/http/errors';
import { ar } from '@/common/infra/i18n/server-text';
import { TeachersRepo } from '@/modules/people/teachers';
import { InternalMeetingsRepo, meetingRoleOf, type MeetingRow } from '@/modules/teaching/classroom';
import {
  FAILED_SHOWN_MS,
  roomKinds,
} from '@/modules/teaching/student-recordings/lesson-books/room';
import {
  BooksRepo,
  toOwnPending,
  type OwnPendingRow,
  type RoomKinds,
} from '@/modules/teaching/student-recordings/lesson-books/store';
import { addsToLibrary, shelfOf, uploadsShow } from './meeting-books.rules';
import type { MeetingLeader, MeetingListCall } from './meeting-books.types';

const LEADS: ReadonlySet<ReturnType<typeof meetingRoleOf>> = new Set(['admin', 'teacher'] as const);

/** A meeting's book sheet: what whoever leads its room may open (docs/82 §3). */
@Injectable()
export class MeetingBooksService {
  constructor(
    private readonly books: BooksRepo,
    private readonly meetings: InternalMeetingsRepo,
    private readonly teachers: TeachersRepo,
  ) {}

  /** 404 meeting_not_found; 403 not_meeting_leader for a login that would not lead its room. */
  async list(call: MeetingListCall, now = new Date()): Promise<MeetingRoomBookList> {
    const meeting = await this.meetings.byId(call.meetingId);
    if (!meeting) throw notFound('meeting_not_found');
    const leader = await this.leaderOf(call.user, meeting);
    const [books, pending] = await Promise.all([
      this.shelf(leader, roomKinds(call.typed)),
      this.pending(leader, now),
    ]);
    const canUpload = can(call.user, 'books.upload_own') && uploadsShow(leader);
    const toLibrary = canUpload && addsToLibrary(leader);
    return { books, ...pending, can_upload: canUpload, uploads_to_library: toLibrary };
  }

  private async leaderOf(user: MeetingListCall['user'], meeting: MeetingRow) {
    if (!LEADS.has(meetingRoleOf(user, meeting))) throw forbidden('not_meeting_leader');
    const teacherId = await this.teachers.idByProfile(user.id);
    const created = meeting.created_by === user.id;
    const managesLibrary = can(user, 'books.manage');
    return { userId: user.id, admin: isAdmin(user), managesLibrary, teacherId, created };
  }

  private async shelf(leader: MeetingLeader, kinds: RoomKinds): Promise<LessonRoomBook[]> {
    const { teacherId } = leader;
    const [library, open] = await Promise.all([
      this.books.library(kinds),
      teacherId === null ? { books: [] } : this.books.roomBooks(teacherId, kinds),
    ]);
    return shelfOf({ leader, library, open: open.books });
  }

  /** Left out for a login that uploads nothing: neither a teacher record nor the library. */
  private async pending(
    leader: MeetingLeader,
    now: Date,
  ): Promise<{ own_pending?: OwnPendingBook[] }> {
    if (leader.teacherId === null && !addsToLibrary(leader)) return {};
    const rows = await this.uploadsOf(leader, new Date(now.getTime() - FAILED_SHOWN_MS));
    return { own_pending: toOwnPending(rows, ar.bookApi.failure) };
  }

  private async uploadsOf(leader: MeetingLeader, since: Date): Promise<OwnPendingRow[]> {
    const { userId, teacherId, created } = leader;
    if (teacherId === null) return this.books.libraryPending(userId, since);
    return created ? this.books.ownPending(teacherId, since) : [];
  }
}
