import type { BoardMessage, Stroke } from '@ab/shared/board';
import { createStore, type StoreApi } from 'zustand/vanilla';
import { boardReducer, canManageBoard, EMPTY_BOARD, lastStrokeOf, type Drawer } from '../model';
import { createBoardPen } from './board-pen';
import type { BoardSink, BoardStore, BoardView } from './board-store.types';

const INITIAL: BoardView = { board: EMPTY_BOARD, tool: 'pen', color: 'ink' };

/** A clear goes out even when this board is already empty: another may still show strokes. */
const clearsForAll = (me: Drawer, msg: BoardMessage): boolean =>
  msg.t === 'clear' && canManageBoard(me.role);

/** Where messages go out; what is said while nobody listens waits for the next listener. */
function outlet() {
  const sinks = new Set<BoardSink>();
  const held: Parameters<BoardSink>[] = [];
  const send: BoardSink = (...said) => {
    if (sinks.size === 0) held.push(said);
    sinks.forEach((sink) => sink(...said));
  };
  const onSend = (sink: BoardSink) => {
    sinks.add(sink);
    held.splice(0).forEach((said) => sink(...said));
    return () => void sinks.delete(sink);
  };
  return { send, onSend };
}

function wiring(me: Drawer, view: StoreApi<BoardView>, send: BoardSink) {
  const apply = (msg: BoardMessage): boolean => {
    const before = view.getState().board;
    const after = boardReducer(before, { msg, from: me });
    view.setState({ board: after });
    return after !== before;
  };
  const act = (msg: BoardMessage) => {
    if (apply(msg) || clearsForAll(me, msg)) send(msg);
  };
  return { act, applyStroke: (stroke: Stroke) => apply({ t: 'draw', stroke }) };
}

export function createBoardStore(me: Drawer): BoardStore {
  const view = createStore<BoardView>(() => INITIAL);
  const { send, onSend } = outlet();
  const { act, applyStroke } = wiring(me, view, send);
  const board = () => view.getState().board;
  return {
    me,
    view,
    pen: createBoardPen({ me, view, apply: applyStroke, send }),
    receive: (input) => view.setState({ board: boardReducer(board(), input) }),
    onSend,
    send,
    setTool: (tool) => view.setState({ tool }),
    setColor: (color) => view.setState({ color, tool: 'pen' }),
    undo: () => {
      const last = lastStrokeOf(board().strokes, me.identity);
      if (last) act({ t: 'undo', id: last.id });
    },
    clear: () => act({ t: 'clear' }),
    setOpen: (open) => act({ t: 'open', open }),
    setStudentsCanDraw: (on) => act({ t: 'perm', studentsCanDraw: on }),
    allow: (who, on) => act({ t: 'allow', who, allow: on }),
  };
}
