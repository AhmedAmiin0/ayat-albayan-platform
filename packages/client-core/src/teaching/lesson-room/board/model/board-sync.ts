import { BOARD_SYNC_MAX_BYTES, type BoardMessage, type Stroke } from '@ab/shared/board';
import type { BoardState } from './board.types';

type BoardSync = Extract<BoardMessage, { t: 'sync' }>;

interface Batch {
  strokes: Stroke[];
  size: number;
}

const sizeOf = (stroke: Stroke): number => JSON.stringify(stroke).length;

/** The next stroke joins the last batch while it stays within `max`; a huge one goes alone. */
const adder =
  (max: number) =>
  (out: Batch[], stroke: Stroke): Batch[] => {
    const last = out.at(-1);
    const size = sizeOf(stroke);
    return last && last.size + size <= max
      ? [...out.slice(0, -1), { strokes: [...last.strokes, stroke], size: last.size + size }]
      : [...out, { strokes: [stroke], size }];
  };

/** The whole board as `sync` messages of about `max` bytes each; an empty board still sends one. */
export function syncMessages(state: BoardState, max = BOARD_SYNC_MAX_BYTES): BoardSync[] {
  const flags = {
    studentsCanDraw: state.studentsCanDraw,
    open: state.open,
    allowed: state.allowed,
  };
  const batches = state.strokes.reduce<Batch[]>(adder(max), []);
  const chunks = batches.length > 0 ? batches.map((b) => b.strokes) : [[]];
  return chunks.map((strokes) => ({ t: 'sync', strokes, ...flags }));
}
