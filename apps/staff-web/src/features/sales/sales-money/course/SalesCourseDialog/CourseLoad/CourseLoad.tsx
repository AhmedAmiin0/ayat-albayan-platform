import { FormAlert, t } from '@ab/web-kit';
import { lessonErrorText } from '@/features/teaching/schedule';
import type { CourseLoadProps } from './CourseLoad.types';

/** The course view while it loads or after it failed to. */
export function CourseLoad({ course }: CourseLoadProps) {
  return (
    <>
      {course.isError && <FormAlert>{lessonErrorText(course.error)}</FormAlert>}
      {course.isPending && <p className="text-sm text-ink-3">{t.common.loading}</p>}
    </>
  );
}
