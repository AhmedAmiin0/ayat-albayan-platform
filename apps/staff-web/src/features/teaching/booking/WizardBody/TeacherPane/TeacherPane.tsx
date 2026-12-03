import { t } from '@ab/web-kit';
import { teacherPatch } from '@/features/teaching/booking/hint';
import { TeacherStep } from '@/features/teaching/booking/steps/slots/TeacherStep';
import { keepsLastTeacher } from './last-teacher';
import type { TeacherPaneProps } from './TeacherPane.types';

export function TeacherPane({ draft, hint, patch }: TeacherPaneProps) {
  const lastTeacher = keepsLastTeacher(draft, hint);
  return (
    <>
      {lastTeacher && <p className="mb-3 text-xs text-ink-2">{t.trialDate.lastTeacher}</p>}
      <TeacherStep
        program={draft.program}
        genderPref={draft.genderPref}
        teacher={draft.teacher}
        hintId={hint?.teacherId ?? draft.missed?.teacherId}
        onChange={(change) => patch(teacherPatch(draft, change, hint))}
      />
    </>
  );
}
