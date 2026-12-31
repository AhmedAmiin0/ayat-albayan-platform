import type { BookAccess } from '@ab/web-kit/classroom/room/books/room/room-books.types';
import { t } from '@ab/web-kit/lib/i18n/i18n';

const inMeeting = (access: BookAccess | null): boolean => access?.target.kind === 'meeting';

/** Whoever only watches is told of the lesson report; nothing marked in a meeting reaches one. */
export const watchLineOf = (access: BookAccess | null): string =>
  inMeeting(access) ? t.bookRoom.watchMeeting : t.bookRoom.watch;

/** Whoever leads a meeting may be an admin or an assistant, so nobody there is called the teacher. */
export const followLineOf = (access: BookAccess | null): string =>
  inMeeting(access) ? t.bookRoom.followMeeting : t.bookRoom.follow;
