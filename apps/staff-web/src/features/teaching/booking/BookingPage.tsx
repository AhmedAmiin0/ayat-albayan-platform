import { useState, type ReactNode } from 'react';
import { Cartouche, PageHead, t } from '@ab/web-kit';
import type { BookSearch } from './api';
import { LeadBooking, StudentBooking } from './booking-entries';
import { emptyDraft, type BookingDraft } from './draft/draft';
import { bookHint } from './hint';
import { KeptBookingWizard, keptKey } from './kept';
import { firstState } from '@/lib/state/first-state';

export { draftFromLead, draftFromStudent } from './booking-entries';

export interface BookingPageProps {
  search: BookSearch;
  /** Reopens /admin/book for another student (with the booking type picked so far). */
  onOpenStudent: (id: string, kind?: BookingDraft['kind']) => void;
  /** Started and not booked yet (the route's leave guard). */
  onUnfinished?: ((unfinished: boolean) => void) | undefined;
}

type Choice = Pick<BookingDraft, 'kind' | 'pkg'>;

type Picked = { from: BookSearch['pkg']; choice: Choice } | null;

const newTitle = (trial: boolean) => (trial ? t.booking.trialTitle : t.booking.title);

/** The admin's pick holds only while the URL's package is the one it was made under. */
function shownChoice(picked: Picked, search: BookSearch) {
  const choice = picked && picked.from === search.pkg ? picked.choice : null;
  return { pkg: choice?.pkg ?? search.pkg ?? 'trial', kind: choice?.kind ?? search.kind };
}

function pageTitle(kind: BookingDraft['kind'] | undefined, trial: boolean): string {
  return kind === 'makeup' ? t.booking.makeup.title : newTitle(trial);
}

/** Entry points per R-SCH-06, R-LEAD-06 and R-SCH-10, or bare (search a student first). */
export function BookingPage({ search, onOpenStudent, onUnfinished }: BookingPageProps) {
  // The title follows the admin's pick; a new URL (another lead or package) forgets the pick.
  const [picked, setPicked] = useState<Picked>(null);
  const { pkg, kind } = shownChoice(picked, search);
  const onChoice = (next: Choice) => setPicked({ from: search.pkg, choice: next });
  const trial = !!search.leadId && pkg === 'trial';
  const hint = bookHint(search);
  const hintKey = [hint?.teacherId, hint?.startsAt].join('-');
  const entry = { onOpenStudent, hint, onChoice, onUnfinished };
  const studentId = search.studentId ?? '';
  const from = firstState(
    [
      [!!studentId, 'student'],
      [!!search.leadId, 'lead'],
    ],
    'bare',
  );
  const body: Record<typeof from, ReactNode> = {
    student: <StudentBooking search={search} studentId={studentId} {...entry} />,
    lead: (
      <LeadBooking
        key={`${search.leadId ?? ''}-${search.pkg ?? 'trial'}-${hintKey}`}
        search={search}
        {...entry}
      />
    ),
    bare: (
      <KeptBookingWizard
        key={`bare-${hintKey}`}
        keepKey={keptKey(search)}
        initial={emptyDraft()}
        primary={null}
        siblings={[]}
        {...entry}
      />
    ),
  };
  return (
    <>
      <PageHead>
        <Cartouche>{pageTitle(kind, trial)}</Cartouche>
      </PageHead>
      {body[from]}
    </>
  );
}
