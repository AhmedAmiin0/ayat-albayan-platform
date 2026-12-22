import type { CrmImport } from '@ab/shared';
import type { ImportMapProps } from './ImportMap/ImportMap.types';
import type { ImportReviewProps } from './ImportReview/ImportReview.types';
import type { ImportRunProps } from './ImportRun/ImportRun.types';
import type { ImportStepsInput } from './ImportScreen.types';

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

const runPart = (i: ImportStepsInput): ImportRunProps | null => {
  const job = jobAt(i, 'run');
  if (job === null) return null;
  const { done: onDone, start: onResume } = i.actions;
  return { job, rule: ruleOf(i), onDone, onResume, busy: i.busy };
};

/** The one step on screen, with what it needs; the others are null. */
export const importSteps = (i: ImportStepsInput) => ({
  pick: i.step === 'pick',
  map: mapPart(i),
  review: reviewPart(i),
  run: runPart(i),
});
