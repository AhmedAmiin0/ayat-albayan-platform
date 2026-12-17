import { Card } from '@ab/web-kit/components/ui/surface/Card';
import { LessonCard } from '@ab/web-kit/portal/lessons/LessonCard';
import { PrepareCard } from '@ab/web-kit/portal/lessons/PrepareCard';
import { Empty } from '@ab/web-kit/portal/lessons/LessonsPanel/Empty';
import { NoMore } from '@ab/web-kit/portal/lessons/LessonsPanel/NoMore';
import type { Props } from './Lessons.types';
import { shownLessons } from './lessons.helpers';

export function Lessons({ lessons, student, skip, exceptNext }: Props) {
  const shown = shownLessons(lessons, skip);
  const None = skip ? NoMore : Empty;
  return (
    <div className="grid gap-3">
      {!exceptNext && <PrepareCard lessons={lessons} />}
      {shown.length === 0 ? (
        <None />
      ) : (
        <ul className="grid gap-3">
          {shown.map((lesson) => (
            <Card asChild key={lesson.id} className="p-4">
              <li>
                <LessonCard lesson={lesson} student={student} />
              </li>
            </Card>
          ))}
        </ul>
      )}
    </div>
  );
}
