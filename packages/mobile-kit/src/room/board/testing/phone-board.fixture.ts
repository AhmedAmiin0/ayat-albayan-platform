import {
  canAllowStudents,
  canDraw,
  canManageBoard,
  createBoardStore,
  type BoardState,
  type Drawer,
} from '@ab/client-core/board';
import type { PhoneBoard } from '../room';

// Test data only: a phone's board for one viewer, on a real board store (no room), so a test
// can read what the tools did from the store.

interface PhoneBoardSeed {
  me?: Drawer;
  enabled?: boolean;
  board?: Partial<BoardState>;
}

export function aPhoneBoard(seed: PhoneBoardSeed = {}): PhoneBoard {
  const me = seed.me ?? { identity: 't', role: 'teacher' };
  const store = createBoardStore(me);
  store.view.setState({ board: { ...store.view.getState().board, ...seed.board } });
  const view = store.view.getState();
  const enabled = seed.enabled ?? true;
  return {
    board: {
      ...view,
      store,
      canDraw: canDraw(me, view.board),
      canManage: canManageBoard(me.role),
      canAllow: canAllowStudents(me.role),
    },
    shown: enabled && view.board.open,
    canOpen: enabled && canManageBoard(me.role),
  };
}
