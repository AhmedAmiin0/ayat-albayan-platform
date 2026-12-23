import { answersLessons, portalViewer, readsOwn } from '@ab/client-core';
import { t } from '@ab/web-kit';
import { ChildBody, ChildHead } from '@/features/children';
import { LessonScreen } from '@/features/next-lesson';
import type { Props } from './HomePage.types';

/**
 * docs/50 §6, docs/72 Part 7 item 7: the lesson screen first; a guardian sees the child's page,
 * switched from the top.
 */
export function HomePage({ student, kind, tab, onTab }: Props) {
  const viewer = portalViewer(kind, student);
  const own = readsOwn(viewer);
  return (
    <div className="grid gap-4">
      <ChildHead student={student} over={own ? t.portal.app.home.greeting : undefined} />
      <LessonScreen student={student} own={own} answers={answersLessons(viewer)} />
      <ChildBody student={student} kind={kind} tab={tab} onTab={onTab} exceptNext />
    </div>
  );
}
