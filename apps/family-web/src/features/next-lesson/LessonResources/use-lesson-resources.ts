import { lessonResourcesApi } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';
import { call } from '@ab/web-kit';
import type { Props } from './LessonResources.types';

const resources = lessonResourcesApi(call);

/** A lesson_resource chat card refreshes this read (its key sits under the lesson's). */
export function useLessonResources({ studentId, lessonId }: Props) {
  const read = useQuery(resources.portalListQuery({ studentId, lessonId }));
  return { read, titleId: useId() };
}
