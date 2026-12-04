import { CourseDone } from '@/sales-course/components/CourseDone';
import { CourseHeld } from '@/sales-course/components/CourseHeld';
import type { StepViewProps } from '@/sales-course/components/CourseWizard/CourseWizard.types';

/** After booking: held for review (no result), else the booked course. */
export function ResultStep({ wizard: w, view, onLeave, transfer }: StepViewProps) {
  const { book, body } = w;
  if (!book.isSuccess || !body) return null;
  if (book.data === null) return <CourseHeld onDone={onLeave} />;
  return (
    <CourseDone result={book.data} body={body} view={view} onDone={onLeave} transfer={transfer} />
  );
}
