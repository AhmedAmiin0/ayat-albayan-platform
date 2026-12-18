import type { MarkKind } from '@ab/shared';
import { createStore, type StoreApi } from 'zustand/vanilla';
import { isLeader } from '../../../mushaf';
import { bandOf, hasWidth, toPageUnits, type PageBox, type PagePoint } from '../../model';
import type { BookStore } from '../../store';
import { BOOK_TOOLS, type BookTool } from './book-pen.schemas';
import type { BookPen, BookPenState } from './book-pen.types';

/** A note stays in its writer's store and only the leader saves it, so a student gets none. */
const STUDENT_TOOLS = BOOK_TOOLS.filter((tool) => tool !== 'note');

const toolsOf = (leads: boolean): readonly BookTool[] => (leads ? BOOK_TOOLS : STUDENT_TOOLS);

/** Whoever may mark gets the tools of their part; anyone else watches. */
export const toolsForBook = (who: { canMark: boolean; leads: boolean }): readonly BookTool[] =>
  who.canMark ? toolsOf(who.leads) : [];

interface TapAt {
  store: BookStore;
  pen: StoreApi<BookPenState>;
  at: PagePoint;
  box: PageBox;
}

type Tap = (tap: TapAt) => void;

const ringOf =
  (k: MarkKind): Tap =>
  ({ store, at }) =>
    void store.mark({ p: store.state.getState().page, ...at, k });

/** A flat drag covers about one printed line of a book page, in page units. */
const ROW_H = 0.03;

const TAPS: Readonly<Record<BookTool, Tap>> = {
  highlight: () => undefined,
  mistake: ringOf('mistake'),
  tajweed: ringOf('tajweed'),
  note: ({ store, pen, at }) => {
    const id = store.mark({ p: store.state.getState().page, ...at, k: 'note' });
    pen.setState({ noteFor: id });
  },
  erase: ({ store, at, box }) => store.erase(at, box),
  point: ({ store, at }) => store.point({ p: store.state.getState().page, ...at }),
};

/**
 * One viewer's pen over the book store. The store still checks every action against the
 * viewer's role, so a tool a viewer may not use changes nothing.
 */
export function createBookPen(store: BookStore): BookPen {
  const tool: BookTool = isLeader(store.me.role) ? 'mistake' : 'point';
  const pen = createStore<BookPenState>()(() => ({ tool, color: 'yellow', noteFor: null }));
  const drag = (start: PagePoint, end: PagePoint, box: PageBox) => {
    const band = bandOf(toPageUnits(start, box), toPageUnits(end, box), ROW_H);
    const { tool: now, color } = pen.getState();
    if (now !== 'highlight' || !hasWidth(band)) return;
    store.highlight({ p: store.state.getState().page, ...band, c: color });
  };
  return {
    state: pen,
    pick: (next) => pen.setState({ tool: next }),
    pickColor: (color) => pen.setState({ color }),
    drag,
    tap: (px, box) => TAPS[pen.getState().tool]({ store, pen, at: toPageUnits(px, box), box }),
    closeNote: () => pen.setState({ noteFor: null }),
  };
}
