export interface LessonRingsProps {
  lesson: { id: string; students: readonly { id: string; name: string }[] };
}
