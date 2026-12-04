import type { Gender, Program } from '@ab/catalog';
import type { BookingTeacherOption } from '@ab/schedule';
import type { BookFailure } from '@/booking/shared/booking-errors';
import type { Step } from '@/booking/trial/lib/steps';
import type { MakeupDraft, MakeupSource } from '@/booking/makeup/makeup-draft';

export interface MakeupWizardProps {
  source: MakeupSource;
}

export interface MakeupFilter {
  program: Program;
  gender: Gender | null;
}

export interface MakeupStepsProps {
  source: MakeupSource;
  draft: MakeupDraft;
  requestId: string;
  filter: MakeupFilter;
  step: Step;
  busy: boolean;
  failure: BookFailure | null;
  patch: (p: Partial<MakeupDraft>) => void;
  setFilter: (f: Partial<MakeupFilter>) => void;
  go: (next: Step) => void;
  onward: () => void;
  submit: () => void;
  pickTeacher: (teacher: BookingTeacherOption) => void;
  pickSlot: (startsAt: string) => void;
  changeSlot: () => void;
}
