import { QueryState } from '@ab/web-kit';
import { JoinNow } from '@/features/join';
import type { Props } from './LessonWayIn.types';
import { useLessonWayIn } from './use-lesson-way-in';

/** The lesson's link as one tap (a tab opened by script is blocked), or the line why not. */
export function LessonWayIn({ lessonId, label }: Props) {
  const { target } = useLessonWayIn({ lessonId });
  return (
    <QueryState query={target} rows={1}>
      {(found) => <JoinNow target={found} label={label} />}
    </QueryState>
  );
}
