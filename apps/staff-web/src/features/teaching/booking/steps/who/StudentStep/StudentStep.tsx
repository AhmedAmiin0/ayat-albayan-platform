import { PickedSiblings } from './PickedSiblings';
import { StudentResults } from './StudentResults';
import type { StudentStepProps } from './StudentStep.types';
import { useStudentStep } from './use-student-step';

/** Step 1 (R-SCH-06): the student, plus siblings for a group lesson, or search for someone else. */
export function StudentStep(props: StudentStepProps) {
  const s = useStudentStep(props);
  return (
    <div className="grid gap-6">
      {props.primary && (
        <PickedSiblings
          primary={props.primary}
          siblings={s.siblings}
          isPicked={s.isPicked}
          onToggle={s.toggle}
        />
      )}
      <StudentResults
        results={s.results}
        onSearch={s.setTerm}
        onOpenStudent={props.onOpenStudent}
      />
    </div>
  );
}
