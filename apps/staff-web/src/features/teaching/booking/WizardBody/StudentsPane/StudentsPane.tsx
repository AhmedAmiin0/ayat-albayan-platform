import { t } from '@ab/web-kit';
import { KindStep } from '@/features/teaching/booking/steps/who/KindStep';
import { LeadStudentStep } from '@/features/teaching/booking/steps/who/LeadStudentStep';
import { StudentStep } from '@/features/teaching/booking/steps/who/StudentStep';
import type { WizardBodyProps } from '@/features/teaching/booking/WizardBody/WizardBody.types';
import { useStudentsPane } from './use-students-pane';

export function StudentsPane(props: WizardBodyProps) {
  const s = useStudentsPane(props);
  return (
    <div className="grid gap-6">
      {s.mode === 'admin' && (
        <KindStep draft={props.draft} leadPath={s.leadPath} onChange={props.patch} />
      )}
      {s.leadPath ? (
        <LeadStudentStep
          value={s.lead}
          tz={props.draft.tz}
          title={props.draft.leadId ? undefined : t.assistantPortal.register.newStudent}
          onChange={s.onLead}
        />
      ) : (
        <StudentStep
          primary={props.primary}
          siblings={props.siblings}
          picked={props.draft.students}
          onPicked={(students) => props.patch({ students })}
          onOpenStudent={props.onOpenStudent}
          single={props.draft.kind === 'makeup'}
        />
      )}
    </div>
  );
}
