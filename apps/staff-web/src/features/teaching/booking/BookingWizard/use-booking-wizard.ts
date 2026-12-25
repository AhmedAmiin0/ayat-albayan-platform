import { useFocusOnChange } from '@ab/web-kit';
import { useRef } from 'react';
import { stepsOf, type BookingDraft } from '@/features/teaching/booking/draft/draft';
import { useCourseClean } from '@/features/teaching/booking/steps/review/SeriesCheck';
import { isNewStudent } from '@/features/teaching/booking/steps/who/new-student';
import { useWizardDraft } from '@/features/teaching/booking/wizard-draft';
import type { BookingWizardProps } from './BookingWizard.types';
import { readinessOf } from './readiness.helpers';

export function useBookingWizard(props: BookingWizardProps) {
  const { primary, onChoice, onOpenStudent } = props;
  const { setTyped, ...wizard } = useWizardDraft(props);
  const { draft, step, setStep } = wizard;
  const section = useRef<HTMLElement>(null);
  useFocusOnChange(section, step);
  const isClean = useCourseClean(draft);
  const patch = (p: Partial<BookingDraft>) => {
    setTyped((d) => ({ ...d, ...p }));
    if (p.pkg || p.kind) onChoice?.({ kind: p.kind ?? draft.kind, pkg: p.pkg ?? draft.pkg });
  };
  const steps = stepsOf(draft);
  const index = steps.indexOf(step);
  const go = (to: number) => setStep(steps[to] ?? step);
  const isLeadPath = primary === null && isNewStudent(draft);
  return {
    ...wizard,
    ...readinessOf(draft, { step, isLeadPath, isClean }),
    patch,
    section,
    steps,
    isFirst: index === 0,
    onBack: () => go(index - 1),
    onNext: () => go(index + 1),
    onOpenStudent: (id: string) => onOpenStudent(id, draft.kind),
  };
}
