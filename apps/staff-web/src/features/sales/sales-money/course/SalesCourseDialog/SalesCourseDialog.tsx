import { useServerNow } from '@ab/client-core';
import type { CourseSubscription, SalesCourseView } from '@ab/shared';
import { useState } from 'react';
import { Dialog, FormAlert, t } from '@ab/web-kit';
import { BookingWizard } from '@/features/teaching/booking/BookingWizard';
import type { BookingDraft } from '@/features/teaching/booking/draft/draft';
import {
  BookingModeContext,
  ChatReturnContext,
  CourseHeldContext,
  useBookingMode,
} from '@/features/teaching/booking/mode';
import { lessonErrorText } from '@/features/teaching/schedule';
import { continuePlan, type ContinuePlan } from '@/features/sales/sales-money/course/course-continue';
import {
  courseDraft,
  courseDraftFor,
  courseFixedText,
  courseHint,
  courseTitle,
  subscriptionStartsText,
} from '@/features/sales/sales-money/course/course-draft';
import { ContinueChoice } from '@/features/sales/sales-money/course/ContinueChoice';
import { CourseSaved } from '@/features/sales/sales-money/course/CourseSaved';
import { SalesPackageCancel } from '@/features/sales/sales-money/course/SalesPackageCancel';
import { SalesRunningCourse } from '@/features/sales/sales-money/course/SalesRunningCourse';
import type { SalesCourseDialogProps } from './SalesCourseDialog.types';
import { useSalesCourseDialog } from './use-sales-course-dialog';

const noop = () => undefined;

type Choice = 'continue' | 'other' | null;

/** Why she can't book it herself. */
function CourseBlocked({ view }: { view: SalesCourseView }) {
  return (
    <p role="status" className="rounded-md bg-sunk px-3.5 py-2.5 text-sm">
      {t.booking.courseBlocked[view.blocked ?? 'subscription_required']}
    </p>
  );
}


/** The previous days prefilled when she continues (or adjusts them); else null (the empty picker). */
const wizardStart = (plan: ContinuePlan | null, continuing: boolean): ContinuePlan | null =>
  continuing ? plan : null;

interface BookingProps {
  view: SalesCourseView;
  draft: BookingDraft;
  onClose: () => void;
}

/** When the previous days are more than the new plan's days a week she removes a day. */
function CourseBooking({ view, draft, onClose }: BookingProps) {
  const [choice, setChoice] = useState<Choice>(null);
  // Hold mode: the picks were kept as a draft, booked after the payment.
  const [saved, setSaved] = useState(false);
  const mode = useBookingMode();
  const now = useServerNow().toISOString();
  const plan = continuePlan(view, now);
  if (saved) return <CourseSaved onClose={onClose} />;
  if (plan && choice === null) {
    return (
      <ContinueChoice view={view} draft={draft} now={now} onContinue={() => setChoice('continue')} onOther={() => setChoice('other')} />
    );
  }
  const start = wizardStart(plan, choice === 'continue') ?? {
    draft: courseDraft(view, now) ?? draft,
    hint: courseHint(view),
  };
  const exit = plan
    ? { label: t.booking.courseChange.backToChoice, onExit: () => setChoice(null) }
    : undefined;
  // Only the assistant's dialog sits on a chat to return to.
  return (
    <ChatReturnContext.Provider value={mode === 'sales' ? onClose : null}>
      <CourseHeldContext.Provider value={() => setSaved(true)}>
        <BookingWizard
          initial={courseDraftFor(mode, start.draft, view)}
          primary={null}
          siblings={[]}
          onOpenStudent={noop}
          hint={start.hint}
          exit={exit}
        />
      </CourseHeldContext.Provider>
    </ChatReturnContext.Provider>
  );
}

function CourseBody({ view, onClose }: { view: SalesCourseView; onClose: () => void }) {
  const draft = courseDraft(view);
  // The admin changes a running course from its card, not here.
  const current = useBookingMode() === 'sales' ? view.current : null;
  const running = current && view.blocked === 'course_exists';
  const body = draft ? (
    <CourseBooking view={view} draft={draft} onClose={onClose} />
  ) : running ? null : (
    <CourseBlocked view={view} />
  );
  if (!current) return body;
  return (
    <SalesRunningCourse view={view} current={current}>
      {body}
    </SalesRunningCourse>
  );
}

function CourseFacts({ sub }: { sub: CourseSubscription }) {
  return (
    <>
      <span className="block">{courseFixedText(sub)}</span>
      <span className="block">{subscriptionStartsText(sub)}</span>
    </>
  );
}

/** Course booking (R-ASST-01): one up to the plan's days a week, never over a clash, no invoice. */
export function SalesCourseDialog(props: SalesCourseDialogProps) {
  const { mode, course, view, close } = useSalesCourseDialog(props);
  const sub = view?.subscription;
  const description = sub ? <CourseFacts sub={sub} /> : undefined;
  return (
    <BookingModeContext.Provider value={mode}>
      <Dialog title={courseTitle(view)} description={description} onClose={close} wide>
        {!view && course.isError && <FormAlert>{lessonErrorText(course.error)}</FormAlert>}
        {!view && course.isPending && <p className="text-sm text-ink-3">{t.common.loading}</p>}
        {view?.hold && (
          <p className="rounded-md bg-gold-wash px-3 py-2 text-xs text-ink">{t.courseDraft.held}</p>
        )}
        {view && <CourseBody view={view} onClose={close} />}
        {mode === 'sales' && view?.subscription && (
          <SalesPackageCancel
            studentId={view.student.id}
            subscriptionId={view.subscription.id}
            label={`${view.student.name} · ${view.student.code}`}
            onDone={close}
          />
        )}
      </Dialog>
    </BookingModeContext.Provider>
  );
}
