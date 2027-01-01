import { BOOK_NOTE_MAX, type BookMessage, type WordLocator } from '@ab/shared';
import type { StoreApi } from 'zustand/vanilla';
import { isLeader, publishesData, without, type MushafSaved } from '../../mushaf';
import {
  bookMarkMessages,
  dropPointer,
  eraseTarget,
  reduceBook,
  type BookSender,
  type BookState,
  type OpenBook,
} from '../model';
import { bookState } from './book-saved';
import type { BookSink, BookStore } from './book-store.types';
import { openMessages } from './open-actions';
import { newestOnWord, wordMessage } from './word-actions';

interface Core {
  me: BookSender;
  state: StoreApi<BookState>;
  /** Applies and sends; false when this viewer's role may not. */
  act: (msg: BookMessage) => boolean;
  send: (msg: BookMessage) => void;
}

/**
 * A leader's unmark goes out even when its own page has no such ring: a student may still show
 * a ring the leader's page lost (a reload, a missed message).
 */
const clearsForAll = (me: BookSender, msg: BookMessage): boolean =>
  isLeader(me.role) && (msg.t === 'unmark' || msg.t === 'unhl');

function wire(me: BookSender, state: StoreApi<BookState>, sinks: Set<BookSink>): Core {
  // Own actions pass the same permission check as a receiver's: what every receiver would drop
  // is neither applied nor sent.
  // A guardian's token sends nothing (docs/73), so its own band would show only on its screen.
  const send = (msg: BookMessage) => sinks.forEach((sink) => sink(msg));
  const act = (msg: BookMessage) => {
    if (!publishesData(me.role)) return false;
    const before = state.getState();
    const after = reduceBook(before, { msg, from: me });
    if (after === before && !clearsForAll(me, msg)) return false;
    state.setState(after);
    send(msg);
    return true;
  };
  return { me, state, act, send };
}

/** A leader who joined while the book was off the stage lacks its marks: they follow the open. */
function openWithMarks({ state, act, send }: Core, book: OpenBook, page: number): void {
  const opened = openMessages(state.getState(), book, page).map(act);
  if (opened.includes(true)) bookMarkMessages(state.getState()).forEach(send);
}

function pageActions(core: Core) {
  const { state, act } = core;
  const goto = (page: number) => void act({ t: 'goto', p: Math.max(1, page) });
  const turn = (by: 1 | -1) => goto(state.getState().page + by);
  return {
    goto,
    next: () => turn(1),
    prev: () => turn(-1),
    open: (book: OpenBook, page = 1) => openWithMarks(core, book, page),
    close: () => void act({ t: 'close' }),
    setStudentPerm: (on: boolean) => void act({ t: 'perm', student: on }),
    point: (at: { p: number; x: number; y: number }) => void act({ t: 'point', ...at }),
    unmark: (id: string) => void act({ t: 'unmark', id }),
    unhighlight: (id: string) => void act({ t: 'unhl', id }),
    eraseWord: (at: WordLocator) => {
      const id = newestOnWord(state.getState(), at);
      if (id !== null) act({ t: 'unmark', id });
    },
    erase: (at: { x: number; y: number }, box: { w: number; h: number }) => {
      const target = eraseTarget(state.getState(), { at, box });
      if (target !== null) act(target);
    },
  };
}

const noteOf = (text: string): string => text.trim().slice(0, BOOK_NOTE_MAX);

function withNote(s: BookState, at: { id: string; text: string }): BookState {
  const rest = without(s.notes, at.id);
  const note = noteOf(at.text);
  const marked = s.marks[at.id] !== undefined || s.words[at.id] !== undefined;
  const ringed = marked && note !== '';
  return { ...s, notes: ringed ? { ...rest, [at.id]: note } : rest };
}

/**
 * One store per room instance and viewer; `newId` names each ring (a uuid), `saved` keeps a
 * leader's book across a reload.
 */
export function createBookStore(
  me: BookSender,
  newId: () => string = () => crypto.randomUUID(),
  saved?: MushafSaved,
): BookStore {
  const sinks = new Set<BookSink>();
  const kept = bookState(me, saved);
  const core = wire(me, kept.state, sinks);
  const { state } = core;
  return {
    me,
    state,
    ...pageActions(core),
    mark: (at) => {
      const id = newId();
      return core.act({ t: 'mark', id, ...at }) ? id : null;
    },
    markWord: (at) => {
      const id = newId();
      return core.act(wordMessage(id, { ...at, p: state.getState().page })) ? id : null;
    },
    highlight: (at) => {
      const id = newId();
      return core.act({ t: 'hl', id, ...at }) ? id : null;
    },
    forgetLast: () => state.setState({ last: null }),
    setNote: (id, text) => state.setState((s) => withNote(s, { id, text })),
    receive: (msg, from) => state.setState((s) => reduceBook(s, { msg, from })),
    forget: (identity) => state.setState((s) => dropPointer(s, identity)),
    whenReady: (run) => kept.whenReady(run),
    onSend: (sink) => {
      sinks.add(sink);
      return () => void sinks.delete(sink);
    },
  };
}
