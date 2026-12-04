import { teacherName, type BookingTeacherOption } from '@ab/schedule';
import { useState } from 'react';
import { t, locale } from '@ab/mobile-kit';
import { backWithin } from '@/core/nav/back-within';
import { useTabOpen } from '@/core/auth/use-tab-open';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { requestId as newRequestId } from '@/core/lib/http/request-id';
import { bookFailure } from '@/booking/shared/booking-errors';
import { stepsFor, type Step } from '@/booking/trial/lib/steps';
import { makeupDraft, type MakeupDraft, type MakeupSource } from '@/booking/makeup/makeup-draft';
import { useBookMakeup } from '@/booking/makeup/use-book-makeup';
import type { MakeupFilter } from './MakeupWizard.types';

const steps = stepsFor('makeup');

const stepLabel = (at: number) =>
  t.booking.stepOf.replace('{n}', String(at + 1)).replace('{total}', String(steps.length));

/** R-SCH-10: teacher filter starts at quran because LessonView has no program yet. */
export function useMakeupWizard(source: MakeupSource) {
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const toSchedule = useTabOpen('schedule');
  const [draft, setDraft] = useState<MakeupDraft>(() => makeupDraft(source));
  const [requestId] = useState(newRequestId);
  const [filter, setFilterState] = useState<MakeupFilter>({ program: 'quran', gender: null });
  const [step, setStep] = useState<Step>('teacher');
  const book = useBookMakeup(requestId);
  const patch = (p: Partial<MakeupDraft>) => setDraft((d) => ({ ...d, ...p }));
  const at = steps.indexOf(step);
  const go = (next: Step) => {
    book.reset();
    setStep(next);
  };
  const onward = () => go(steps[at + 1] ?? 'confirm');
  const leave = () => backWithin(toSchedule ? '/schedule' : '/more');
  const back = () => (book.isSuccess || at === 0 ? leave() : go(steps[at - 1] ?? 'teacher'));
  const position = stepLabel(at);
  const pickTeacher = (teacher: BookingTeacherOption) => {
    patch({ teacher: { id: teacher.id, name: teacherName(teacher, locale) }, startsAt: null });
    onward();
  };
  const pickSlot = (startsAt: string) => {
    patch({ startsAt });
    onward();
  };
  const changeSlot = () => {
    patch({ startsAt: null });
    go('slot');
  };
  const stepProps = {
    source,
    draft,
    requestId,
    filter,
    step,
    busy: book.isPending,
    failure: book.isError ? bookFailure(book.error, cycle, tz) : null,
    patch,
    setFilter: (f: Partial<MakeupFilter>) => setFilterState((old) => ({ ...old, ...f })),
    go,
    onward,
    submit: () => book.mutate(draft),
    pickTeacher,
    pickSlot,
    changeSlot,
  };
  return { book, back, leave, position, stepProps };
}
