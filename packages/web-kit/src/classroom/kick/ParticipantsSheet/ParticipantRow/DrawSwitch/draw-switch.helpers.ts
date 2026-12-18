import { isFamilySide } from '@ab/schedule';
import type { DrawSwitchProps } from './DrawSwitch.types';

/** The staff let one family seat (a link guest, a guardian) write on the board. */
export const showsDrawSwitch = ({ tile, board }: DrawSwitchProps): boolean =>
  board.canManage && !tile.isLocal && isFamilySide(tile.role);

/** Every-student drawing already covers this seat: shown on, not turned off one by one. */
export const coveredByAll = ({ board }: DrawSwitchProps): boolean => board.state.studentsCanDraw;

export const drawsNow = (props: DrawSwitchProps): boolean =>
  coveredByAll(props) || props.board.state.allowed.includes(props.tile.identity);
