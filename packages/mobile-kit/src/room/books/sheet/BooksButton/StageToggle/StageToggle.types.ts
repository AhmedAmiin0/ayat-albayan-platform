import type { RoomMushaf } from '../../../../mushaf';
import type { BookAccess, RoomBooks } from '../../../room';

export interface StageToggleProps {
  books: Pick<RoomBooks, 'store' | 'refused'>;
  access: BookAccess;
  mushaf: Pick<RoomMushaf, 'mushaf' | 'canShare'>;
}
