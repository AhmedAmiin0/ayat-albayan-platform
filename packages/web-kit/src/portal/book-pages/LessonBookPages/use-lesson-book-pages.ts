import { lessonBookPagesQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import type { LessonBookPages } from '@ab/shared';
import { useId } from 'react';
import { queryStateOf } from '@ab/web-kit/components/ui/display/query-state';
import { call } from '@ab/web-kit/lib/http/api/api';
import type { LessonBookPagesProps } from './LessonBookPages.types';

const noPages = (data: LessonBookPages): boolean => data.pages.length === 0;

/** A lesson without marked pages shows no block at all, so most lessons stay as they were. */
export function useLessonBookPages({ lessonId }: LessonBookPagesProps) {
  const query = useQuery(lessonBookPagesQuery(call, lessonId));
  return {
    query,
    headingId: useId(),
    hidden: queryStateOf(query, noPages) === 'empty',
    retry: () => void query.refetch(),
  };
}
