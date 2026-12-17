import { lessonResourcesApi } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';
import { call, t } from '@ab/web-kit';
import type { Props } from './LessonResources.types';

const resources = lessonResourcesApi(call);
const S = t.portal.lessonScreen;

/** A lesson_resource chat card refreshes this read (its key sits under the lesson's). */
export function useLessonResources({ studentId, lessonId, previous = false }: Props) {
  const read = useQuery(resources.portalListQuery({ studentId, lessonId }));
  const empty = read.data?.items.length === 0;
  return {
    read,
    titleId: useId(),
    title: previous ? S.previousResources : S.resources,
    hidden: previous && (empty || read.isError),
  };
}
