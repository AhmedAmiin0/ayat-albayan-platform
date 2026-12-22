import { crmImportStatusSchema, type CrmImport } from '@ab/shared';
import { z } from 'zod';
import type { ImportMapProps } from './ImportMap/ImportMap.types';
import type { ImportReviewProps } from './ImportReview/ImportReview.types';
import type { ImportRunProps } from './ImportRun/ImportRun.types';
import type { ImportStep, ImportStepsInput } from './ImportScreen.types';

const jobAt = (i: ImportStepsInput, step: ImportStepsInput['step']): CrmImport | null =>
  i.step === step ? i.job : null;

const mapPart = (i: ImportStepsInput): ImportMapProps | null => {
  const job = jobAt(i, 'map');
  if (job === null || i.choices === null) return null;
  const { setChoices: onChange, toReview: onNext, toPick: onBack } = i.actions;
  return { job, choices: i.choices, onChange, onNext, onBack, busy: i.busy };
};

/** The duplicate rule the counts were made with: «already there» says what it does to them. */
const ruleOf = (i: ImportStepsInput): string => i.choices?.rule ?? 'fill';

const reviewPart = (i: ImportStepsInput): ImportReviewProps | null => {
  const job = jobAt(i, 'review');
  if (job === null) return null;
  return { job, rule: ruleOf(i), onBack: i.actions.toMap, onRun: i.actions.start, busy: i.busy };
};

/** The report names what happened by the rule the import ran with. */
const runPart = (i: ImportStepsInput): ImportRunProps | null => {
  const job = jobAt(i, 'run');
  if (job === null) return null;
  const { done: onDone, start: onResume } = i.actions;
  return { job, rule: job.rule ?? ruleOf(i), onDone, onResume, busy: i.busy };
};

type StepRule = (chosen: ImportStep) => ImportStep;
const own: StepRule = (chosen) => chosen;
const run: StepRule = () => 'run';

/** A run started, ended or failed always shows the run; before it, the step the person is on. */
const STEP_AT = z
  .record(crmImportStatusSchema, z.custom<StepRule>())
  .readonly()
  .decode({ uploaded: own, previewed: own, running: run, finished: run, failed: run });

interface StepAsk {
  job: CrmImport | null;
  open: boolean;
  chosen: ImportStep;
}

/** The step shown: picking with no import, else as its status says (also on coming back). */
export function stepOf({ job, open, chosen }: StepAsk): ImportStep {
  if (!open) return 'pick';
  return job === null ? chosen : STEP_AT[job.status](chosen);
}

/** The one step on screen, with what it needs; the others are null. */
export const importSteps = (i: ImportStepsInput) => ({
  pick: i.step === 'pick',
  map: mapPart(i),
  review: reviewPart(i),
  run: runPart(i),
});
