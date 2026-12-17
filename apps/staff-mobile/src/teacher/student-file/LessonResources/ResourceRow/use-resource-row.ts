import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { openOutside, t } from '@ab/mobile-kit';
import {
  refreshResources,
  resourcesApi,
} from '@/teacher/student-file/LessonResources/resources-api';
import type { ResourceRowProps, ResourceRowView } from './ResourceRow.types';

/** One material: open it in the phone's own app (a signed link), delete after asking. */
export function useResourceRow({ resource }: ResourceRowProps): ResourceRowView {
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
    kind: t.studentChannel.cards.resourceKinds[resource.kind],
    removeLabel: t.teacherLessonPanel.resources.removeOf.replace('{title}', resource.title),
    open: url ? () => openOutside(url) : null,
    asking,
    ask: () => setAsking(true),
    close: () => setAsking(false),
    confirm: () => remove.mutate(),
    removing: remove.isPending,
    error: remove.isError ? t.teacherLessonPanel.errors.failed : null,
  };
}
