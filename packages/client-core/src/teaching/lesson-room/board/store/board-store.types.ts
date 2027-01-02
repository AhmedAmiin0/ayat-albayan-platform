import type { BoardMessage, PenColor } from '@ab/shared/board';
import type { StoreApi } from 'zustand/vanilla';
import type { BoardInput, BoardState, Drawer } from '../model';

export type BoardTool = 'pen' | 'eraser';

/** The shared board plus this viewer's own pen. */
export interface BoardView {
  board: BoardState;
  tool: BoardTool;
  color: PenColor;
}

export type BoardSink = (msg: BoardMessage, to?: string[]) => void;

/** Draws locally at once and streams the stroke out in small batches while it grows. */
export interface BoardPen {
  begin(x: number, y: number): void;
  extend(x: number, y: number): void;
  end(): void;
  /** Sends the points that still wait for their batch. */
  flush(): void;
}

/**
 * One room's board for one viewer. Own actions pass the receivers' permission check before they
 * apply and go out through `onSend`; those made while nobody listens there wait for the next one.
 */
export interface BoardStore {
  readonly me: Drawer;
  readonly view: StoreApi<BoardView>;
  readonly pen: BoardPen;
  receive(input: BoardInput): void;
  onSend(sink: BoardSink): () => void;
  /** Out to one participant (a sync answer) or everyone, without applying it here. */
  send(msg: BoardMessage, to?: string[]): void;
  setTool(tool: BoardTool): void;
  setColor(color: PenColor): void;
  undo(): void;
  clear(): void;
  setOpen(open: boolean): void;
  setStudentsCanDraw(on: boolean): void;
  allow(who: string, on: boolean): void;
}
