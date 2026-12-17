import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';
import { ApiError, portalJoinTargetQuery } from '@ab/web-kit';
import type { Props } from './LessonJoinPage.types';

/** The API answers 404 for a lesson that is not this login's student's. */
const isNotTheirs = (error: unknown): boolean => error instanceof ApiError && error.status === 404;

export function useLessonJoinPage({ lessonId }: Props) {
  const read = useQuery(portalJoinTargetQuery(lessonId));
  const titleId = useId();
  return { read, titleId, missing: isNotTheirs(read.error) };
}
