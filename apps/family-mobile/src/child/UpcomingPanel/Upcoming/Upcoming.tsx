import { EmptyState, Section, t } from '@ab/mobile-kit';
import {
  LessonResources,
  NextLessonCard,
  PrepareCard,
  RescheduleCard,
  UpcomingList,
} from '@/lessons';
import type { UpcomingProps } from './Upcoming.types';
import { useUpcoming } from './use-upcoming';

/**
 * docs/72 Part 7 item 7, in this order: the next lesson with its way in, its resources, the last
 * held lesson's resources, the last report (its homework and plan), the request to change the
 * time; then the lessons after it.
 */
export function Upcoming({ lessons, student, own }: UpcomingProps) {
  const { now, next, previous, reported } = useUpcoming(lessons, student.id);
  return (
    <>
      {next ? (
        <NextLessonCard lesson={next} student={student} full own={own} />
      ) : (
        <EmptyState title={t.portal.lessonsEmpty} />
      )}
      {next ? <LessonResources studentId={student.id} lessonId={next.id} /> : null}
      {previous ? <LessonResources studentId={student.id} lessonId={previous} previous /> : null}
      {reported ? (
        <Section title={t.portal.lessonScreen.lastReport}>
          <PrepareCard lessons={lessons} student={student} full own={own} />
        </Section>
      ) : null}
      {next ? <RescheduleCard lesson={next} student={student} now={now} /> : null}
      <UpcomingList lessons={lessons.lessons} student={student} now={now} own={own} />
    </>
  );
}
