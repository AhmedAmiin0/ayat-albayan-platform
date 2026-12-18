import { isFamilySide, type JoinRole } from '@ab/schedule';
import type { RoomBookPerm } from '../../host-types';

export const permOnRow = (perm: RoomBookPerm | null, role: JoinRole | null): RoomBookPerm | null =>
  isFamilySide(role) ? perm : null;
