import { useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import type { RoomTarget } from '@ab/schedule';
import { useEffect } from 'react';
import type { Call } from '../../../../core/http';
import type { OpenBook } from '../model';
import { bookPageQuery, roomBooksQuery } from './books.query-options';
import { askedWhile } from './list-refusal';
import { prefetchBeside } from './prefetch-beside';
import type { BookPageView, BookRoomAccess, RoomBookList } from './books-pages.types';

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
  const { call, token } = room;
  const { kind, id: roomId } = room.target;
  const { id, version } = at.book;
  useEffect(() => {
    const ahead = { target: { kind, id: roomId }, token, bookId: id, version, page: at.page };
    prefetchBeside(client, { call, page: ahead, count });
  }, [client, call, kind, roomId, token, id, version, at.page, count]);
  return read;
}

/**
 * The leader's books for the books sheet, read only while `on` (the sheet is open) and never
 * again once refused (listRefused).
 */
export function useRoomBookList(input: {
  call: Call;
  target: RoomTarget;
  on: boolean;
}): UseQueryResult<RoomBookList> {
  return useQuery({ ...roomBooksQuery(input.call, input.target), enabled: askedWhile(input.on) });
}
