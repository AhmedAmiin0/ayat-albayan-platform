import type { TrialDateResult } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, Field, FormAlert, Input, t } from '@ab/web-kit';
import {
  conflictsOf,
  errorCode,
  lessonErrorText,
  ConflictNotice,
} from '@/features/teaching/schedule';
import { toBookingRequest, type BookingDraft } from '@/features/teaching/booking/draft/draft';
import { useBookingMode } from '@/features/teaching/booking/mode';
import { ReviewSummary } from '@/features/teaching/booking/steps/review/ReviewSummary';
import {
  createTrialDate,
  refreshAfterTrialDate,
  TRIAL_DATES_KEY,
} from '@/features/teaching/booking/trial-date/api';
import { TrialDateNotes } from './TrialDateNotes';

export interface TrialReviewStepProps {
  draft: BookingDraft;
  /** Back to the slot step after a conflict or a past start. */
  onChangeSlot: () => void;
  onPatch: (patch: Partial<BookingDraft>) => void;
  onDone: (result: TrialDateResult) => void;
}

function useTrialSend(draft: BookingDraft, onDone: TrialReviewStepProps['onDone']) {
  const queryClient = useQueryClient();
  const mode = useBookingMode();
  const send = useMutation({
    mutationFn: (override?: string) => {
      const body = toBookingRequest(draft, override);
      if (!body) throw new Error('incomplete draft');
      return createTrialDate(body, mode);
    },
    onSuccess: async (result) => {
      await refreshAfterTrialDate(queryClient);
      onDone(result);
    },
    // trial_changed and the like: the next open builds its draft from a fresh history.
    onError: () => queryClient.invalidateQueries({ queryKey: TRIAL_DATES_KEY }),
  });
  return { send, admin: mode === 'admin' };
}

function MeetingLinkField({
  value,
  onPatch,
}: Pick<TrialReviewStepProps, 'onPatch'> & { value: string }) {
  return (
    <div className="sm:max-w-[460px]">
      <Field label={t.booking.meetingLink} hint={t.trialDate.meetingLinkHint}>
        {(p) => (
          <Input
            {...p}
            type="url"
            dir="ltr"
            value={value}
            onChange={(e) => onPatch({ meetingLink: e.target.value })}
          />
        )}
      </Field>
    </div>
  );
}

/** A start already past sends back to the slot step; any other refusal is named. */
function SendRefusal({ error, onPickAgain }: { error: Error; onPickAgain: () => void }) {
  const past = errorCode(error) === 'date_in_past';
  return (
    <FormAlert>
      {past ? t.booking.firstLessonPast : lessonErrorText(error)}
      {past && (
        <Button type="button" variant="secondary" size="sm" className="ms-3" onClick={onPickAgain}>
          {t.booking.changeSlot}
        </Button>
      )}
    </FormAlert>
  );
}

function SubmitRow({ pending, onSubmit }: { pending: boolean; onSubmit: () => void }) {
  return (
    <div className="flex justify-end">
      <Button type="button" size="lg" disabled={pending} onClick={onSubmit}>
        {pending ? t.trialDate.submitting : t.trialDate.submit}
      </Button>
    </div>
  );
}

/** Link optional (empty uses the teacher's, hers https); only the admin may override a 409. */
export function TrialReviewStep({ draft, onChangeSlot, onPatch, onDone }: TrialReviewStepProps) {
  const { send, admin } = useTrialSend(draft, onDone);
  const conflicts = conflictsOf(send.error);
  const pickAgain = () => {
    onPatch({ startsAt: null, extra: [] });
    onChangeSlot();
  };
  return (
    <div className="grid gap-5">
      <ReviewSummary draft={draft} />
      {draft.trialDate && <TrialDateNotes trial={draft.trialDate} tz={draft.tz} />}
      <MeetingLinkField value={draft.meetingLink} onPatch={onPatch} />
      {conflicts && (
        <ConflictNotice
          conflicts={conflicts}
          teacherTz={draft.teacher?.tz}
          busy={send.isPending}
          onChangeSlot={onChangeSlot}
          onOverride={admin ? (reason) => send.mutate(reason) : undefined}
        />
      )}
      {!conflicts && send.error && <SendRefusal error={send.error} onPickAgain={pickAgain} />}
      {!conflicts && <SubmitRow pending={send.isPending} onSubmit={() => send.mutate(undefined)} />}
    </div>
  );
}
