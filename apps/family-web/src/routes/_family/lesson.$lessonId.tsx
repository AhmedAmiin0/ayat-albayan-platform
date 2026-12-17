import { createFileRoute } from '@tanstack/react-router';
import { LessonEntry } from '@/features/join';
import { parseLessonSearch } from '@/features/recordings';

/** A sent lesson (docs/50 §6) with ?studentId=, or the way in from a join link (docs/71 Part 3). */
export const Route = createFileRoute('/_family/lesson/$lessonId')({
  validateSearch: parseLessonSearch,
  component: Lesson,
});

function Lesson() {
  const { lessonId } = Route.useParams();
  const { studentId } = Route.useSearch();
  return <LessonEntry lessonId={lessonId} studentId={studentId} />;
}
