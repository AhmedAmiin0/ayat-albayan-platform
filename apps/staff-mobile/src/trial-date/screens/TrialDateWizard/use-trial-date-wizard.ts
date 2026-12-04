import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { backOr } from '@/core/nav/back-within';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { requestId as newRequestId } from '@/core/lib/http/request-id';
import { useTrialDate } from '@/trial-date/lib/queries';
import {
  trialDateBody,
  trialDateDraft,
  type TrialDateDraft,
} from '@/trial-date/lib/trial-date-body';
import type { Step, TrialDateWizardProps } from './TrialDateWizard.types';

const STEPS: readonly Step[] = ['teacher', 'slot', 'confirm'];
const stepName = (s: Step) =>
  ({
    teacher: t.booking.steps.teacher,
    slot: t.booking.steps.slot,
    confirm: t.booking.steps.review,
  })[s];

type WizardInput = Pick<TrialDateWizardProps, 'history' | 'fallback'>;

/** One request id per wizard (R-SCH-06/07, rule 8). */
export function useTrialDateWizard({ history, fallback }: WizardInput) {
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const [draft, setDraft] = useState<TrialDateDraft>(() => trialDateDraft(history));
  const [requestId] = useState(newRequestId);
  const [step, setStep] = useState<Step>('teacher');
  const book = useTrialDate(history.student_id);
  const patch = (p: Partial<TrialDateDraft>) => setDraft((d) => ({ ...d, ...p }));
  const at = STEPS.indexOf(step);
  const go = (next: Step) => {
    book.reset();
    setStep(next);
  };
  const leave = () => backOr(fallback);
  const position = t.booking.stepOf
    .replace('{n}', String(at + 1))
    .replace('{total}', String(STEPS.length));
  return {
    cycle,
    tz,
    draft,
    patch,
    step,
    go,
    book,
    leave,
    body: trialDateBody(draft, requestId),
    back: () => (book.isSuccess || at === 0 ? leave() : go(STEPS[at - 1] ?? 'teacher')),
    subtitle: book.isSuccess ? undefined : `${position} · ${stepName(step)}`,
  };
}
