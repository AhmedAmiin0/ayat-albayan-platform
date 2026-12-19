import { RingButton } from '@ab/web-kit';
import type { TeacherRingProps } from './TeacherRing.types';
import { useTeacherRing } from './use-teacher-ring';

/** Ring the lesson's teacher into the room (docs/79 §2); the server decides when it shows. */
export function TeacherRing(p: TeacherRingProps) {
  const { view, teacher, refusal, busy, ring } = useTeacherRing(p);
  return <RingButton view={view} name={teacher} refusal={refusal} busy={busy} onRing={ring} />;
}
