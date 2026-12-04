import { useServerNow, type TeacherChoice } from '@ab/client-core';
import {
  continueFits,
  courseOpensOn,
  prefillDays,
  type BookedCourse,
  type PrefilledPick,
  type SalesCourseView,
} from '@ab/shared';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { requestId as newRequestId } from '@/core/lib/http/request-id';
import { courseRequest } from '@/sales-course/lib/course-body';
import { useBookCourse } from '@/sales-course/hooks/course-queries';
import {
  COURSE_STEPS,
  firstStep,
  stepBack,
  stepNumber,
  type CourseStep,
} from '@/sales-course/lib/course-steps';
import { useKnownTeacher } from '@/sales-course/hooks/use-known-teacher';
import { ConfirmStep } from './ConfirmStep';
import { OpeningStep } from './OpeningStep';
import { ResultStep } from './ResultStep';
import { SlotStep } from './SlotStep';
import type { CourseWizardProps } from './CourseWizard.types';

const STEP_VIEWS = {
  continue: OpeningStep,
  teacher: OpeningStep,
  slot: SlotStep,
  confirm: ConfirmStep,
};

/** A booked course shows its result; until then the current step. */
const viewOf = (done: boolean, step: CourseStep) => (done ? ResultStep : STEP_VIEWS[step]);

interface PicksInput {
  view: SalesCourseView;
  now: string;
  go: (next: CourseStep) => void;
}

/** The teacher and weekly times: picked by hand, or carried over from the previous course. */
function useCoursePicks({ view, now, go }: PicksInput) {
  const [same, setSame] = useState(false);
  const [teacher, setTeacher] = useState<TeacherChoice>({ id: '', name: '' });
  const [picks, setPicks] = useState<string[]>([]);
  const [prefilled, setPrefilled] = useState<PrefilledPick[]>([]);
  const pickTeacher = (next: TeacherChoice) => {
    setTeacher(next);
    setPrefilled([]);
    setPicks([]);
    go('slot');
  };
  const continueSame = (prev: BookedCourse, opens: string) => {
    const days = prefillDays({ days: prev.days, from: opens, tz: view.student.tz, now });
    setTeacher({ id: prev.teacherId, name: '' });
    setPrefilled(days);
    setPicks(days.map((p) => p.at));
    setSame(true);
    go(continueFits(view) ? 'confirm' : 'slot');
  };
  const other = () => {
    setSame(false);
    go('teacher');
  };
  return { same, teacher, picks, setPicks, prefilled, pickTeacher, continueSame, other };
}

/** R-ASST-01, R-SCH-06: package, length and zone are never asked; rule 8 id per wizard. */
export function useCourseWizard({ view, onLeave }: Pick<CourseWizardProps, 'view' | 'onLeave'>) {
  const previous = view.previous ?? null;
  const now = useServerNow().toISOString();
  const [step, setStep] = useState<CourseStep>(firstStep(previous !== null));
  const [requestId] = useState(newRequestId);
  const book = useBookCourse(view.hold === true);
  const known = useKnownTeacher(view.student.program, previous?.teacherId);
  const go = (next: CourseStep) => {
    book.reset();
    setStep(next);
  };
  const p = useCoursePicks({ view, now, go });
  const { picks, prefilled } = p;
  const body = courseRequest({ view, teacherId: p.teacher.id, picks, requestId, prefilled });
  const back = () => {
    const prev = book.isSuccess
      ? null
      : stepBack({ step, same: p.same, renewal: previous !== null });
    (prev ? () => go(prev) : onLeave)();
  };
  const position = t.booking.stepOf
    .replace('{n}', String(stepNumber(step)))
    .replace('{total}', String(COURSE_STEPS.length));
  return {
    ...p,
    cycle: useClockCycle(),
    tz: useViewerTz(),
    now,
    step,
    go,
    back,
    book,
    known,
    body,
    opensOn: courseOpensOn(view, now),
    Body: viewOf(book.isSuccess && body !== null, step),
    submit: () => (body ? book.mutate(body) : undefined),
    shownName: p.teacher.name || known.name,
    subtitle: book.isSuccess ? view.student.name : `${view.student.name} · ${position}`,
  };
}
