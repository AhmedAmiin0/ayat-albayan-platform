import type { WordLocator } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useStore } from 'zustand';
import type { Call } from '../../../../core/http';
import type { OpenBook } from '../model';
import { typedTextQuery, type BookRoomAccess } from '../pages';
import type { BookStore } from '../store';
import { typedPageView, wordMarksOf, wordSignature } from './typed-view';
import type { TypedPageRead, WordMarks } from './typed.types';

interface RoomAccess extends BookRoomAccess {
  call: Call;
}

/** The typed book's page on screen, read once per version with this viewer's room token. */
export function useTypedPage(
  room: RoomAccess,
  at: { book: OpenBook; page: number },
): TypedPageRead {
  const { call, target, token } = room;
  const query = { target, token, bookId: at.book.id, version: at.book.version };
  const read = useQuery(typedTextQuery(call, query));
  const book = read.data?.book ?? null;
  return {
    book,
    view: book && typedPageView(book, at.page),
    failed: read.isError,
    retry: () => void read.refetch(),
  };
}

/** One word's marks on the page on screen; a mark elsewhere leaves this word alone. */
export function useWordMarks(store: BookStore, at: WordLocator): WordMarks {
  return wordMarksOf(useStore(store.state, (s) => wordSignature(s, at)));
}
