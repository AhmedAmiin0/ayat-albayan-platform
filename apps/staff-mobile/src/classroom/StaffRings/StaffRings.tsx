import { LessonRing, space } from '@ab/mobile-kit';
import { View } from 'react-native';
import type { StaffRingsProps } from './StaffRings.types';

/**
 * One ring per student of the lesson (docs/79 §3); the server hides the one already in the room,
 * and outside the lesson's window every one of them.
 */
export function StaffRings({ open, lessonId, students }: StaffRingsProps) {
  if (!open) return null;
  return (
    <View style={{ gap: space[2] }}>
      {students.map((s) => (
        <LessonRing key={s.id} side="staff" lessonId={lessonId} studentId={s.id} name={s.name} />
      ))}
    </View>
  );
}
