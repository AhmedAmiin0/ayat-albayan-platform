import { lessonBookRoutes, meetingBookRoutes } from '@ab/shared';
import type { BookKeys } from './books-pages.types';

// The version is in a page's key, so a new upload never reads a page cached from the old file.
export const bookKeys: BookKeys = {
  lesson: lessonBookRoutes.list.key,
  meeting: meetingBookRoutes.list.key,
  pages: (bookId, version) => ['books', bookId, version, 'page'],
  page: (bookId, version, page) => ['books', bookId, version, 'page', page],
  text: (bookId, version) => ['books', bookId, version, 'text'],
};
