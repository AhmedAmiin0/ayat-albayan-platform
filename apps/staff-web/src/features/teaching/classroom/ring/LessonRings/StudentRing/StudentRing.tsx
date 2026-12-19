import { RingButton } from '@ab/web-kit';
import type { StudentRingProps } from './StudentRing.types';
import { useStudentRing } from './use-student-ring';

export function StudentRing(p: StudentRingProps) {
  const { view, refusal, busy, ring } = useStudentRing(p);
  if (!view.show) return null;
  return (
    <div className="grid gap-1">
      {p.named && <p className="text-xs text-ink-3">{p.student.name}</p>}
      <RingButton view={view} name={p.student.name} refusal={refusal} busy={busy} onRing={ring} />
    </div>
  );
}
