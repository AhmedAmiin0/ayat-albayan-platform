import type { PayoutStatus } from '@ab/catalog';
import type { TimeEditMode, TimeEditResult } from '@ab/schedule';
import type { TimeEditPlan } from './time-edit.plan';

type Changes = Pick<TimeEditPlan, 'startChanged' | 'durationChanged'> & { notifyOn: boolean };
type Effects = Pick<TimeEditPlan, 'retimeOpen' | 'refreshPdf' | 'notify' | 'ignoredConflicts'>;

/**
 * A move retimes an open lesson and tells the guardian; a correction records what happened, so
 * only the report PDF follows it and the weekly grid and time-off are not checked.
 */
const EFFECTS: Record<TimeEditMode, (changes: Changes) => Effects> = {
  move: ({ startChanged, notifyOn }) => ({
    retimeOpen: startChanged,
    refreshPdf: false,
    notify: startChanged && notifyOn,
    ignoredConflicts: [],
  }),
  correct: ({ startChanged, durationChanged }) => ({
    retimeOpen: false,
    refreshPdf: startChanged || durationChanged,
    notify: false,
    ignoredConflicts: ['outside_availability', 'time_off'],
  }),
};

/** The side effects of one time edit, by its mode. */
export const timeEditEffects = (mode: TimeEditMode, changes: Changes): Effects =>
  EFFECTS[mode](changes);

/** A correction of a lesson in a draft payout month leaves that draft stale (R-PAY-02). */
export const payoutFlag = (
  mode: TimeEditMode,
  status: PayoutStatus | null,
): TimeEditResult['payout'] => (mode === 'correct' && status === 'draft' ? 'draft_stale' : 'none');
