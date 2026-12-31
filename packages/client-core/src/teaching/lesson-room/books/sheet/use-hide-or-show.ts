import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useStore } from 'zustand';
import { apiErrorCode } from '../../../../core/http';
import { isLeader } from '../../mushaf';
import type { LastBook } from '../model';
import {
  askedWhile,
  bookPageQuery,
  isOtherVersion,
  roomBooksQuery,
  typedTextQuery,
} from '../pages';
import { sheetActions } from './sheet-actions';
import { stageOffer } from './stage-offer';
import type { StageToggle, StageToggleInput } from './stage-toggle.types';
import { useStageShown } from './use-stage-shown';

type Room = Pick<StageToggleInput, 'books' | 'access'>;
type Shower = Pick<StageToggleInput, 'books' | 'access' | 'onRefused'>;

/** Asks the server again, not the cache: a book switched off since is refused here. */
const readAgain = (client: QueryClient, { access }: Room, { book, page }: LastBook) => {
  const { call, ...room } = access;
  const at = { ...room, bookId: book.id, version: book.version };
  const now = { staleTime: 0 };
  return book.typed === true
    ? client.query({ ...typedTextQuery(call, at), ...now })
    : client.query({ ...bookPageQuery(call, { ...at, page }), ...now });
};

/**
 * A refused book leaves the stage for everyone and is not offered again; its leader is told,
 * unless they have put another book there since.
 */
function dropRefused({ books, onRefused }: Shower, refused: LastBook): void {
  if (books.state.getState().book?.id === refused.book.id) books.close();
  const { book, last } = books.state.getState();
  if (last?.book.id !== refused.book.id) return;
  books.forgetLast();
  if (book === null) onRefused();
}

/** Refused, or its text changed since: this version can never be shown again. */
const isGone = (error: unknown): boolean =>
  apiErrorCode(error) === 'book_pages_refused' || isOtherVersion(error);

function showLast(client: QueryClient, room: Shower): void {
  const { last } = room.books.state.getState();
  if (last === null) return;
  room.books.open(last.book, last.page);
  readAgain(client, room, last).catch((error: unknown) => {
    if (isGone(error)) dropRefused(room, last);
  });
}

/**
 * In a lesson only its teacher opens books; an admin visiting it has the mushaf (docs/82 §4). An
 * admin joins as admin in their own lesson too: there the lesson's list is answered, not refused,
 * so it is read once there is a book to hide or to show again.
 */
function useOpensBooks({ books, access }: Room, hasBook: boolean): boolean {
  const { call, target } = access;
  const mayTeach = target.kind === 'lesson' && books.me.role === 'admin';
  const enabled = askedWhile(mayTeach && hasBook);
  const list = useQuery({ ...roomBooksQuery(call, target), enabled, refetchInterval: false });
  const leadsHere = target.kind === 'meeting' || books.me.role === 'teacher';
  return leadsHere || list.data !== undefined;
}

/**
 * The leader's one button: hides what is on the stage for everybody and shows it again on the
 * same page; before anything was shown, the mushaf. Null: nothing to do, so no button.
 */
export function useHideOrShow(input: StageToggleInput): StageToggle | null {
  const client = useQueryClient();
  const { books, mushaf, quranOn } = input;
  const { book, quran } = useStageShown(books, mushaf);
  const last = useStore(books.state, (s) => s.last);
  const opensBooks = useOpensBooks(input, book !== null || last !== null);
  const offer = stageOffer({ book, quran, last, opensBooks, quranOn });
  const sheet = sheetActions({ books, mushaf, hide: () => undefined });
  const hideQuran = () => {
    sheet.stop();
    books.forgetLast();
  };
  const PRESS = {
    hide: { book: sheet.stop, quran: hideQuran },
    show: { book: () => showLast(client, input), quran: () => mushaf.open() },
  };
  if (offer === null || !isLeader(books.me.role)) return null;
  return { ...offer, press: PRESS[offer.does][offer.what] };
}
