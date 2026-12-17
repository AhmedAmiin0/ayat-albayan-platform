import { useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import type { LessonRoomBookList } from '@ab/shared';
import { useEffect } from 'react';
import type { Call } from '../../../../core/http';
import type { OpenBook } from '../model';
import { bookPageQuery, lessonBooksQuery } from './books.query-options';
import { prefetchBeside } from './prefetch-beside';
import type { BookPageView, BookRoomAccess } from './books-pages.types';

interface RoomAccess extends BookRoomAccess {
  call: Call;
}

/** The page on screen of the open book; once its count is known the pages beside it load ahead. */
export function useBookPage(
  room: RoomAccess,
  at: { book: OpenBook; page: number },
): UseQueryResult<BookPageView> {
  const client = useQueryClient();
  const page = { ...room, bookId: at.book.id, version: at.book.version, page: at.page };
  const read = useQuery(bookPageQuery(room.call, page));
  const count = read.data?.count ?? 0;
  const { call, lessonId, token } = room;
  const { id, version } = at.book;
  useEffect(() => {
    const ahead = { lessonId, token, bookId: id, version, page: at.page };
    prefetchBeside(client, { call, page: ahead, count });
  }, [client, call, lessonId, token, id, version, at.page, count]);
  return read;
}

/** The teacher's books for the «الكتب» sheet, read only while `on` (the sheet is open). */
export function useLessonBooks(input: {
  call: Call;
  lessonId: string;
  on: boolean;
}): UseQueryResult<LessonRoomBookList> {
  return useQuery({ ...lessonBooksQuery(input.call, input.lessonId), enabled: input.on });
}
