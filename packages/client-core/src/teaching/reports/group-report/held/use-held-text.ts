import type { ReportView } from '@ab/shared';
import { useUnsentMark } from '../../../report-draft';
import type { FormSends } from '../group-report.types';
import { heldText, newerCopy } from './held-text';
import type { HeldFacts, HeldForm, HeldState } from './held-text.types';
import { sendPhase, sendRefused } from '../send-outcome';
import { useTellPhase } from '../student-form-port';

interface Words extends Pick<HeldFacts, 'changed' | 'tried' | 'unsent'> {
  /** A refusal leaves words behind: a first send always does, a correction once it was typed. */
  atStake: boolean;
}

type Held = HeldState & { refused: boolean };

const NO_DRAFT = { changed: false, failed: false };

const WORDS: Record<ReportView['status'], (form: HeldForm) => Words> = {
  draft: ({ draft = NO_DRAFT, submit }) => ({
    changed: draft.changed,
    unsent: draft.failed,
    tried: Boolean(submit.error),
    atStake: true,
  }),
  submitted: ({ edited, mode }) => ({
    changed: edited,
    unsent: mode.mode === 'editing',
    tried: false,
    atStake: edited,
  }),
};

const isLate = ({ showsClosed = false, mode }: HeldForm): boolean =>
  showsClosed && mode.mode === 'closed';

/** Over a newer report, or after the time to edit, sending again meets a refusal. */
function sendsOf({ report, submit, mode }: HeldForm, held: Held): FormSends {
  const { pending, failed } = sendPhase(submit, mode.locked);
  const stranded = held.late || held.overtaken;
  return {
    sent: report.status === 'submitted',
    pending,
    failed: failed && !held.newer,
    unsaved: held.unsaved,
    refused: held.refused || stranded,
  };
}

/** Tells the row what a form is busy with, and says what of it only the form has. */
export function useHeldText(form: HeldForm): HeldState {
  const { report, submit, mode } = form;
  const newer = newerCopy(report, form.read, form.same);
  const late = isLate(form);
  const refused = sendRefused(submit, mode.locked);
  const { atStake, unsent, ...words } = WORDS[report.status](form);
  const facts = { ...words, newer, final: refused && atStake, unsent: unsent || late };
  const unsaved = heldText(facts);
  const held: HeldState = {
    unsaved,
    newer: newer !== 'none',
    overtaken: unsaved && newer === 'other',
    late: unsaved && late,
    settled: !unsaved && !submit.isPending,
  };
  useTellPhase(report.student_id, sendsOf(form, { ...held, refused }));
  useUnsentMark(report.id, unsaved);
  return held;
}
