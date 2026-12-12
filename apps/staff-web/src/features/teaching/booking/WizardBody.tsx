import type { StudentRef, TrialDateResult, StudentLabel as PickedStudent } from '@ab/shared';
import type { BookingResult } from '@ab/schedule';
import { t } from '@ab/web-kit';
import { mediaPhone } from './steps/review/booked';
import type { BookingDraft, StepKey } from './draft/draft';
import { teacherPatch, type BookHint } from './hint';
import { InvoiceStep } from './invoice/InvoiceStep';
import { addGuest, dropStudent } from './draft/draft.families';
import { KindStep } from './steps/who/KindStep';
import { LeadStudentStep } from './steps/who/LeadStudentStep';
import { MissedLessonStep } from './steps/who/MissedLessonStep';
import { useBookingMode } from './mode';
import { isNewStudent } from './steps/who/new-student';
import { PackageStep } from './steps/package/PackageStep';
import { guardianCountry } from './steps/package/price';
import { ReviewStep } from './steps/review/ReviewStep';
import { SlotStep } from './steps/slots/SlotStep';
import { StudentStep } from './steps/who/StudentStep';
import { TeacherStep } from './steps/slots/TeacherStep';
import { TrialReviewStep } from './trial-date/dialog/TrialReviewStep';

export interface WizardBodyProps {
  step: StepKey;
  draft: BookingDraft;
  patch: (patch: Partial<BookingDraft>) => void;
  /** The student the wizard opened for (profile entry), else null. */
  primary: PickedStudent | null;
  siblings: readonly StudentRef[];
  onOpenStudent: (id: string) => void;
  hint: BookHint | null;
  /** From a missed lesson's drawer: the makeup step preselects it. */
  missedLessonId: string | undefined;
  onGoto: (step: StepKey) => void;
  onBooked: (result: BookingResult) => void;
  onTrialDone?: ((result: TrialDateResult) => void) | undefined;
}

/** The wizard owns the chrome: step list, next and back. */
export function WizardBody(props: WizardBodyProps) {
  const {
    step,
    draft,
    patch,
    primary,
    siblings,
    onOpenStudent,
    hint,
    missedLessonId,
    onGoto,
    onBooked,
  } = props;
  const mode = useBookingMode();
  switch (step) {
    case 'students': {
      const leadPath = isNewStudent(draft) && !primary;
      return (
        <div className="grid gap-6">
          {mode === 'admin' && <KindStep draft={draft} leadPath={leadPath} onChange={patch} />}
          {leadPath ? (
            <LeadStudentStep
              value={draft.newStudent ?? { name: '', guardianName: '', guardianPhone: '' }}
              tz={draft.tz}
              title={draft.leadId ? undefined : t.assistantPortal.register.newStudent}
              onChange={({ newStudent, ...rest }) =>
                patch({
                  ...rest,
                  ...(newStudent
                    ? {
                        newStudent,
                        country: guardianCountry({ phone_e164: newStudent.guardianPhone }),
                      }
                    : {}),
                })
              }
            />
          ) : (
            <StudentStep
              primary={primary}
              siblings={siblings}
              picked={draft.students}
              onPicked={(students) => patch({ students })}
              onOpenStudent={onOpenStudent}
              single={draft.kind === 'makeup'}
              guests={draft.guests ?? []}
              familyPhone={draft.chatPhone}
              onAddGuest={(row) => patch(addGuest(draft, row))}
              onRemove={(id) => patch(dropStudent(draft, id))}
            />
          )}
        </div>
      );
    }
    case 'missed':
      return <MissedLessonStep draft={draft} preselectId={missedLessonId} onChange={patch} />;
    case 'teacher':
      return (
        <>
          {draft.trialDate && hint && draft.teacher?.id === hint.teacherId && (
            <p className="mb-3 text-xs text-ink-2">{t.trialDate.lastTeacher}</p>
          )}
          <TeacherStep
            program={draft.program}
            genderPref={draft.genderPref}
            teacher={draft.teacher}
            hintId={hint?.teacherId ?? draft.missed?.teacherId}
            onChange={(change) => patch(teacherPatch(draft, change, hint))}
          />
        </>
      );
    case 'package':
      return <PackageStep draft={draft} onChange={patch} />;
    case 'slot':
      return <SlotStep draft={draft} onChange={patch} />;
    case 'invoice':
      return <InvoiceStep draft={draft} chatPhone={mediaPhone(draft)} onChange={patch} />;
    case 'review':
      if (draft.trialDate) {
        return (
          <TrialReviewStep
            draft={draft}
            onChangeSlot={() => onGoto('slot')}
            onPatch={patch}
            onDone={(r) => props.onTrialDone?.(r)}
          />
        );
      }
      return (
        <ReviewStep
          draft={draft}
          onMeetingLink={(meetingLink) => patch({ meetingLink })}
          onChangeSlot={() => onGoto('slot')}
          onInvoice={() => onGoto('invoice')}
          onBooked={onBooked}
          onPatch={patch}
        />
      );
  }
}
