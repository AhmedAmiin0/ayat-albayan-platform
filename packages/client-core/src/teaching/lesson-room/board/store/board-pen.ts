import type { Stroke } from '@ab/shared/board';
import type { StoreApi } from 'zustand/vanilla';
import { ERASER_WIDTH, PEN_WIDTH, strokeId, type Drawer } from '../model';
import type { BoardPen, BoardSink, BoardView } from './board-store.types';

/** Points go out in batches of this many while drawing (same stroke id), the rest on lift. */
const BATCH = 8;

interface PenWiring {
  me: Drawer;
  view: StoreApi<BoardView>;
  /** Applies a stroke (or more of one) here, after the permission check. */
  apply: (stroke: Stroke) => boolean;
  send: BoardSink;
}

function strokeOf(wiring: PenWiring, seq: number): Stroke {
  const { tool, color } = wiring.view.getState();
  const erase = tool === 'eraser';
  const width = erase ? ERASER_WIDTH : PEN_WIDTH;
  return {
    id: strokeId(wiring.me.identity, seq),
    by: wiring.me.identity,
    color,
    width,
    erase,
    pts: [],
  };
}

export function createBoardPen(wiring: PenWiring): BoardPen {
  let seq = 0;
  let current: Stroke | null = null;
  let pending: number[] = [];
  const flush = () => {
    if (current && pending.length > 0)
      wiring.send({ t: 'draw', stroke: { ...current, pts: pending } });
    pending = [];
  };
  const add = (stroke: Stroke, x: number, y: number) => {
    pending = [...pending, x, y];
    wiring.apply({ ...stroke, pts: [x, y] });
    if (pending.length >= BATCH * 2) flush();
  };
  return {
    begin: (x, y) => {
      seq += 1;
      const stroke = strokeOf(wiring, seq);
      current = wiring.apply({ ...stroke, pts: [x, y] }) ? stroke : null;
      pending = current ? [x, y] : [];
    },
    extend: (x, y) => current && add(current, x, y),
    end: () => {
      flush();
      current = null;
    },
    flush,
  };
}
