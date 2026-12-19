import { StudentRing } from './StudentRing';
import type { LessonRingsProps } from './LessonRings.types';

/**
 * A ring per student of the lesson (docs/79 §2); the server hides each one while that student
 * is in the room, outside the window, or with lesson calls off.
 */
export function LessonRings({ lesson }: LessonRingsProps) {
  const named = lesson.students.length > 1;
  return (
    <div className="grid gap-2">
      {lesson.students.map((s) => (
        <StudentRing key={s.id} lessonId={lesson.id} student={s} named={named} />
      ))}
    </div>
  );
}
