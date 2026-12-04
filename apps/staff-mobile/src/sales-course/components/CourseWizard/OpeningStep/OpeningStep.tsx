import { CourseOpening } from '@/sales-course/components/CourseOpening';
import type { StepViewProps } from '@/sales-course/components/CourseWizard/CourseWizard.types';

/** Continue the previous course's days, or pick a teacher. */
export function OpeningStep({ wizard: w, view, change, transfer }: StepViewProps) {
  if (w.step !== 'continue' && w.step !== 'teacher') return null;
  return (
    <CourseOpening
      view={view}
      step={w.step}
      opensOn={w.opensOn}
      known={w.known}
      change={change}
      onSame={w.continueSame}
      onOther={w.other}
      onPick={w.pickTeacher}
      transfer={transfer}
    />
  );
}
