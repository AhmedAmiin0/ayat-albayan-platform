import { canJoinMeeting, meetingRoomName } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { TeachersRepo } from '@/modules/people/teachers';
import {
  CLASSROOM_CONFIG,
  classroomConfigOf,
  InternalMeetingsRepo,
  notConfigured,
  type ClassroomConfigSource,
  type MeetingRow,
} from '@/modules/teaching/classroom';
import { joinOfToken, refused } from '@/modules/teaching/student-recordings/lesson-books/room';
import { BooksRepo, type BookRow } from '@/modules/teaching/student-recordings/lesson-books/store';
import { servedIn } from './meeting-books.rules';

interface Reader {
  meetingId: string;
  bookId: string;
  token: string;
  now: Date;
}

const deny = (): never => {
  throw refused();
};

/**
 * A reader holds a room token signed for this very meeting while it can be joined by server time,
 * and asks for a book its room may read; 403 book_pages_refused otherwise, whatever the reason.
 */
@Injectable()
export class MeetingGate {
  constructor(
    @Inject(CLASSROOM_CONFIG) private readonly config: ClassroomConfigSource,
    private readonly meetings: InternalMeetingsRepo,
    private readonly teachers: TeachersRepo,
    private readonly books: BooksRepo,
  ) {}

  /** The book's row, ready or not: the caller reads it as pages or as text. */
  async bookOf(reader: Reader): Promise<BookRow> {
    this.assertToken(reader);
    const meeting = await this.openMeeting(reader);
    const book = (await this.books.byId(reader.bookId)) ?? deny();
    return servedIn(book, await this.creatorTeacher(meeting, book)) ? book : deny();
  }

  private assertToken({ meetingId, token, now }: Reader): void {
    const cfg = classroomConfigOf(this.config);
    if (!cfg) throw notConfigured();
    if (joinOfToken(cfg, token, now)?.room !== meetingRoomName(meetingId)) deny();
  }

  private async openMeeting({ meetingId, now }: Reader): Promise<MeetingRow> {
    const [meeting, win] = await Promise.all([
      this.meetings.byId(meetingId),
      this.meetings.joinWindow(),
    ]);
    return meeting && canJoinMeeting(meeting, now, win) ? meeting : deny();
  }

  /** Read only for a teacher's own book: a library book does not depend on who created it. */
  private async creatorTeacher(meeting: MeetingRow, book: BookRow): Promise<string | null> {
    const asks = book.audience === 'owner' && meeting.created_by !== null;
    return asks ? this.teachers.idByProfile(meeting.created_by ?? '') : null;
  }
}
