import { isFamilySide } from '@ab/schedule';
import type { DrawSwitchProps } from './DrawSwitch.types';

/** The staff let one family seat (a link guest, a guardian) write on the board. */
export const showsDrawSwitch = ({ person, board }: DrawSwitchProps): boolean =>
  board.canManage && !person.local && isFamilySide(person.role);

/** Every-student drawing already covers this seat: on, and not turned off one by one. */
export const coveredByAll = ({ board }: DrawSwitchProps): boolean => board.board.studentsCanDraw;

export const drawsNow = (props: DrawSwitchProps): boolean =>
  coveredByAll(props) || props.board.board.allowed.includes(props.person.identity);
