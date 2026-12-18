import type { JoinRole } from '@ab/schedule';
import type { RoomBookPerm } from '../../host-types';

export interface BookPermSwitchProps {
  perm: RoomBookPerm | null;
  /** The row's person: the switch sits on the family's rows only (a guest or a guardian). */
  role: JoinRole | null;
}
