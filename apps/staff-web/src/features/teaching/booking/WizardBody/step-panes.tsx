import type { ReactNode } from 'react';
import type { StepKey } from '@/features/teaching/booking/draft/draft';
import { InvoiceStep } from '@/features/teaching/booking/invoice/InvoiceStep';
import { MissedLessonStep } from '@/features/teaching/booking/steps/who/MissedLessonStep';
import { PackageStep } from '@/features/teaching/booking/steps/package/PackageStep';
import { mediaPhone } from '@/features/teaching/booking/steps/review/booked';
import { SlotStep } from '@/features/teaching/booking/steps/slots/SlotStep';
import { ReviewPane } from './ReviewPane';
import { StudentsPane } from './StudentsPane';
import { TeacherPane } from './TeacherPane';
import type { WizardBodyProps } from './WizardBody.types';

export const STEP_PANES: Record<StepKey, (p: WizardBodyProps) => ReactNode> = {
  students: (p) => <StudentsPane {...p} />,
  missed: (p) => (
    <MissedLessonStep draft={p.draft} preselectId={p.missedLessonId} onChange={p.patch} />
  ),
  teacher: (p) => <TeacherPane draft={p.draft} hint={p.hint} patch={p.patch} />,
  package: (p) => <PackageStep draft={p.draft} onChange={p.patch} />,
  slot: (p) => <SlotStep draft={p.draft} onChange={p.patch} />,
  invoice: (p) => (
    <InvoiceStep draft={p.draft} chatPhone={mediaPhone(p.draft)} onChange={p.patch} />
  ),
  review: (p) => <ReviewPane {...p} />,
};
