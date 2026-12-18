import { lessonBookPagesQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { call, useScreenFocused } from '@ab/mobile-kit';
import type { LessonPagesProps } from './LessonPages.types';

/** The page links are signed for minutes: never on the disk cache (a restart would show none). */
const meta = { noPersist: true };

/** The lesson's marked book pages; a lesson without any shows no part at all. */
export function useLessonPages({ lessonId }: LessonPagesProps) {
  const read = useQuery({
    ...lessonBookPagesQuery(call, lessonId),
    meta,
    subscribed: useScreenFocused(),
  });
  return { read, hidden: read.data?.pages.length === 0 };
}
