import type { BookedCourse, CourseChangeCheck } from '@ab/shared';
import { counted } from '@ab/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, FormAlert, t, useClock, useViewerTz } from '@ab/web-kit';
import { conflictsOf, lessonErrorText, ConflictNotice } from '@/features/teaching/schedule';
import { dateLabel } from '@/features/teaching/schedule';
import { useBookingMode } from '@/features/teaching/booking/mode';
import { pickedText } from '@/features/teaching/booking/steps/slots/SlotStep';
import {
  changeCourse,
  courseChangeCheckQuery,
  useCourseChangeTarget,
  type CourseChangeBody,
} from './api';
import { currentDaysText, newDaysText } from './change-text';
import { refreshAfterCourseChange } from './refresh';

export interface ChangeReviewProps {
  body: CourseChangeBody;
  /** Its zone (the family's clock), current days and teacher's zone (a clash on their clock). */
  course: Pick<BookedCourse, 'tz' | 'days' | 'teacherTz'>;
  onChangeSlot: () => void;
  onDone: (message: string) => void;
}

type SummaryProps = Pick<ChangeReviewProps, 'body' | 'course'> & { check: CourseChangeCheck };

/** The current and the new days, then what is left, the new last lesson and the first new one. */
function ChangeSummary({ body, course, check }: SummaryProps) {
  const clock = { ...useClock(), tz: useViewerTz() };
  const { tz } = course;
  return (
    <div role="status" className="rounded-md bg-sunk px-3.5 py-2.5 text-sm tabular-nums">
      <ul className="grid gap-1">
        <li>{currentDaysText(course.days, tz, clock)}</li>
        <li className="font-semibold">{newDaysText(body, tz, clock)}</li>
        <li className="font-semibold">
          {counted(t.booking.courseChange.remaining, check.remaining)}
        </li>
        <li>{t.booking.courseChange.newEnd.replace('{date}', dateLabel(check.endsOn))}</li>
        <li>
          {t.booking.courseChange.firstNew.replace('{when}', pickedText(body.startsAt, tz, clock))}
        </li>
      </ul>
    </div>
  );
}

/** A failed save that is not a clash names its refusal, also after saving over a clash. */
function SaveRefusal({ error }: { error: Error | null }) {
  const text = useChangeErrorText();
  if (!error || conflictsOf(error)) return null;
  return <FormAlert>{text(error)}</FormAlert>;
}

/** The refusal's text: the target's own codes (the profile's same_teacher…), then the booking's. */
function useChangeErrorText(): (error: unknown) => string {
  const target = useCourseChangeTarget();
  return (error) => target?.errorText?.(error) ?? lessonErrorText(error);
}

/** The check's refusal, with the way back to the slot picker. */
function CheckRefusal({ error, onChangeSlot }: { error: Error; onChangeSlot: () => void }) {
  const errorText = useChangeErrorText();
  return (
    <FormAlert>
      {errorText(error)}
      <Button type="button" variant="secondary" size="sm" className="ms-3" onClick={onChangeSlot}>
        {t.booking.changeSlot}
      </Button>
    </FormAlert>
  );
}

interface FooterProps {
  canSave: boolean;
  busy: boolean;
  onBack: () => void;
  onSave: () => void;
}

/** Back always; save only while no clash is shown. */
function ReviewFooter({ canSave, busy, onBack, onSave }: FooterProps) {
  return (
    <div className="flex flex-wrap justify-end gap-2.5 border-t border-rule pt-4">
      <Button type="button" variant="ghost" onClick={onBack}>
        {t.booking.back}
      </Button>
      {canSave && (
        <Button type="button" disabled={busy} onClick={onSave}>
          {busy ? t.booking.courseChange.submitting : t.booking.courseChange.submit}
        </Button>
      )}
    </div>
  );
}

const OVERRIDE = {
  override: t.booking.courseChange.overrideSave,
  reason: t.booking.courseChange.overrideReason,
};

/** Only the admin may save over a clash, with a reason (R-SCH-04). */
export function ChangeReview({ body, course, onChangeSlot, onDone }: ChangeReviewProps) {
  const mode = useBookingMode();
  const queryClient = useQueryClient();
  const target = useCourseChangeTarget();
  const check = useQuery(courseChangeCheckQuery(body, mode, target));
  const save = useMutation({
    mutationFn: (override?: string) =>
      changeCourse(override ? { ...body, override: { reason: override } } : body, mode, target),
    onSuccess: async () => {
      await refreshAfterCourseChange(queryClient, mode);
      onDone(t.booking.courseChange.done);
    },
  });
  if (check.isError) return <CheckRefusal error={check.error} onChangeSlot={onChangeSlot} />;
  if (!check.data) return <p className="text-sm text-ink-3">{t.booking.courseChange.checking}</p>;
  const clashes = check.data.conflicts.length > 0 ? check.data.conflicts : null;
  const conflicts = conflictsOf(save.error) ?? clashes;
  return (
    <section aria-label={t.booking.courseChange.review} className="grid gap-4">
      <ChangeSummary body={body} course={course} check={check.data} />
      {conflicts && (
        <ConflictNotice
          conflicts={conflicts}
          teacherTz={course.teacherTz}
          busy={save.isPending}
          labels={OVERRIDE}
          onChangeSlot={onChangeSlot}
          onOverride={mode === 'admin' ? (reason) => save.mutate(reason) : undefined}
        />
      )}
      <SaveRefusal error={save.error} />
      <ReviewFooter
        canSave={!conflicts}
        busy={save.isPending}
        onBack={onChangeSlot}
        onSave={() => save.mutate(undefined)}
      />
    </section>
  );
}
