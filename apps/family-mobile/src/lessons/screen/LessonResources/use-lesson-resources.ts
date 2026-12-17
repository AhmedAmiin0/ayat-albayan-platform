import { t } from '@ab/mobile-kit';
import { useLessonResources as useResourcesRead } from '@/portal';
import type { LessonResourcesProps } from './LessonResources.types';

const S = t.portal.lessonScreen;

/** A previous or past lesson's section only shows with something in it. */
const showsEmpty = ({ previous, quiet }: LessonResourcesProps): boolean => !previous && !quiet;

export function useLessonResources(props: LessonResourcesProps) {
  const read = useResourcesRead(props.studentId, props.lessonId);
  const nothing = read.isError || read.data?.items.length === 0;
  return {
    read,
    title: props.previous ? S.previousResources : S.resources,
    hidden: nothing && !showsEmpty(props),
  };
}
