import { t } from '../../../lib/i18n/i18n';

/** What the room calls its people and its marks: a meeting has no teacher, student or report. */
export const roomWords = ({ meeting }: { meeting: boolean }) =>
  meeting ? t.mushaf.meeting : t.mushaf;
