import type { BookAccess } from '@ab/web-kit/classroom/room/books/room/room-books.types';
import { t } from '@ab/web-kit/lib/i18n/i18n';

/** Whoever only watches is told of the lesson report; nothing marked in a meeting reaches one. */
export const watchLineOf = (access: BookAccess | null): string =>
  access?.target.kind === 'meeting' ? t.bookRoom.watchMeeting : t.bookRoom.watch;
