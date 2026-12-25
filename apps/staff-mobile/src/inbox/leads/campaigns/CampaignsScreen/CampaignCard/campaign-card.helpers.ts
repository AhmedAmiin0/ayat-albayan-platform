import type { BroadcastRow } from '@ab/shared';
import { t } from '@ab/mobile-kit';

/** The reach line (reaches n, leaves out m) once started; a draft has no count yet. */
export const cardSubtitle = (row: BroadcastRow): string =>
  row.people_total === null
    ? t.crm.campaigns.states.draft
    : t.crm.campaigns.columns.reach + ': ' + String(row.people_total);
