import { Button, t } from '@ab/web-kit';
import { ConflictNotice } from '@/features/teaching/schedule';
import { CourseCheckNotice } from '@/features/teaching/booking/steps/review/CourseCheckNotice';
import { DuplicateNotice } from '@/features/teaching/booking/steps/review/DuplicateNotice';
import { MeetingLinkField } from '@/features/teaching/booking/steps/review/MeetingLinkField';
import { ReviewSummary } from '@/features/teaching/booking/steps/review/ReviewSummary';
import { OutsideNote } from '@/features/teaching/booking/steps/slots/other-time';
import { BookingErrorAlert } from './BookingErrorAlert';
import type { ReviewStepProps } from './ReviewStep.types';
import { useReviewStep } from './use-review-step';

/** A 409 lists conflicts with override and reason (R-SCH-04); sales has no link or override. */
export function ReviewStep(props: ReviewStepProps) {
  const { draft, onChangeSlot } = props;
  const s = useReviewStep(props);
  return (
    <div className="grid gap-5">
      <ReviewSummary draft={draft} />
      <OutsideNote draft={draft} />
      {s.mode === 'admin' && (
        <MeetingLinkField
          value={draft.meetingLink}
          hint={t.booking.meetingLinkHint}
          onChange={props.onMeetingLink}
        />
      )}
      <p className="text-xs text-ink-3">{t.booking.confirmationNote}</p>
      {s.duplicates && (
        <DuplicateNotice candidates={s.duplicates} onUse={s.onUseStudent} onNew={s.onNewStudent} />
      )}
      {s.conflicts ? (
        <ConflictNotice
          conflicts={s.conflicts}
          teacherTz={s.teacherTz}
          busy={s.pending}
          onChangeSlot={onChangeSlot}
          onOverride={s.onOverride}
        />
      ) : (
        s.showError && (
          <BookingErrorAlert
            error={s.error}
            past={s.past}
            backToInvoice={s.backToInvoice}
            onPastSlot={s.onPastSlot}
            onFixInvoice={s.onFixInvoice}
          />
        )
      )}
      {s.showCourseCheck && (
        <CourseCheckNotice draft={draft} series={s.series} onChangeSlot={onChangeSlot} />
      )}
      {s.showSubmit && (
        <div className="flex justify-end">
          <Button type="button" size="lg" disabled={s.submitDisabled} onClick={s.onSubmit}>
            {s.pending ? t.booking.submitting : t.booking.submit}
          </Button>
        </div>
      )}
    </div>
  );
}
