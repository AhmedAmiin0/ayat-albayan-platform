import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { backWithin } from '@/core/nav/back-within';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { requestId as newRequestId } from '@/core/lib/http/request-id';
import { useTreeBase } from '@/core/nav/tree-base';
import { bookFailure } from '@/booking/shared/booking-errors';
import { useBookingMode } from '@/booking/shared/booking-mode';
import {
  draftFromLead,
  type BookingLead,
  type StudentChoice,
  type TrialDraft,
} from '@/booking/trial/lib/draft';
import { stepsFor, type Step } from '@/booking/trial/lib/steps';
import { useBookTrial } from '@/booking/trial/lib/use-book-trial';

export function useTrialWizard(lead: BookingLead, subscribe: boolean) {
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const [draft, setDraft] = useState(() => draftFromLead(lead, subscribe ? '8' : 'trial'));
  // One per wizard, made now: the invoice uploads under it and the booking replays by it (rule 8).
  const [requestId] = useState(newRequestId);
  const steps = stepsFor(draft.kind);
  const [step, setStep] = useState<Step>('contact');
  // The answer to a duplicate_student 409 sticks, so a retry after a dropped reply sends it again.
  const [choice, setChoice] = useState<StudentChoice>(null);
  const book = useBookTrial(requestId);
  // The sales tree has no lead screen: a wizard opened without history falls back to its chats.
  const base = useTreeBase();
  const kindTitle = draft.kind === 'trial' ? t.booking.trialTitle : t.subscriptions.new;
  // A salesperson's registration from the chat is always a trial.
  const title = useBookingMode() === 'sales' ? t.inbox.registerNew : kindTitle;
  const patch = (p: Partial<TrialDraft>) => setDraft((d) => ({ ...d, ...p }));
  const at = steps.indexOf(step);
  const leave = () => backWithin(base ? `${base}/inbox` : `/inbox/${lead.id}`);
  const go = (next: Step) => {
    book.reset();
    setStep(next);
  };
  const back = () => (book.isSuccess || at === 0 ? leave() : go(steps[at - 1] ?? 'contact'));
  const submit = (c?: StudentChoice) => {
    const next = c ?? choice;
    setChoice(next);
    book.mutate({ draft, choice: next });
  };
  const position = t.booking.stepOf
    .replace('{n}', String(at + 1))
    .replace('{total}', String(steps.length));
  const failure = book.isError ? bookFailure(book.error, cycle, tz) : null;
  return {
    book,
    draft,
    step,
    steps,
    requestId,
    title,
    position,
    failure,
    patch,
    go,
    back,
    leave,
    submit,
  };
}
