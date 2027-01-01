import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { RoomMushaf } from './room-mushaf.types';

/** What the room calls its people and its marks: a meeting has no teacher, student or report. */
export const roomWords = ({ meeting }: Pick<RoomMushaf, 'meeting'>) =>
  meeting ? t.mushaf.meeting : t.mushaf;
