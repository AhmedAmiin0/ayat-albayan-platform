import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { openAfter, t } from '@ab/web-kit';
import {
  refreshResources,
  resourcesApi,
} from '@/features/teaching/teacher-students/file/LessonResources/resources-api';
import type { ResourceItemProps, ResourceItemView } from './ResourceItem.types';

const r = t.teacherLessonPanel.resources;

/** One material: open its link (a file's is signed for an hour), delete after asking. */
export function useResourceItem({ resource }: ResourceItemProps): ResourceItemView {
  const client = useQueryClient();
  const [asking, setAsking] = useState(false);
  const remove = useMutation({
    mutationFn: () => resourcesApi.remove(resource.id),
    onSuccess: async () => {
      setAsking(false);
      await refreshResources(client, resource.lesson_id);
    },
  });
  const url = resource.url;
  return {
    words: r,
    kind: t.studentChannel.cards.resourceKinds[resource.kind],
    removeLabel: r.removeOf.replace('{title}', resource.title),
    canOpen: url !== null,
    open: () => void openAfter(() => Promise.resolve(url ?? '')),
    asking,
    ask: () => setAsking(true),
    close: () => setAsking(false),
    confirm: () => remove.mutate(),
    removing: remove.isPending,
    error: remove.isError ? t.teacherLessonPanel.errors.failed : null,
  };
}
