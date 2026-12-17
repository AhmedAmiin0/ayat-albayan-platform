import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { openOutside, t } from '@ab/mobile-kit';
import { resourceWrites } from '@/teacher/student-file/LessonResources/resources-api';
import type { ResourceRowProps, ResourceRowView } from './ResourceRow.types';

/** One material: open it in the phone's own app (a signed link), delete after asking. */
export function useResourceRow({ resource }: ResourceRowProps): ResourceRowView {
  const remove = useMutation(resourceWrites(useQueryClient()).remove);
  const [asking, setAsking] = useState(false);
  const { id, url, title } = resource;
  return {
    kind: t.studentChannel.cards.resourceKinds[resource.kind],
    removeLabel: t.teacherLessonPanel.resources.removeOf.replace('{title}', title),
    open: url ? () => openOutside(url) : null,
    asking,
    ask: () => setAsking(true),
    close: () => setAsking(false),
    confirm: () =>
      remove.mutate({ id, lessonId: resource.lesson_id }, { onSuccess: () => setAsking(false) }),
    removing: remove.isPending,
    error: remove.isError ? t.teacherLessonPanel.errors.failed : null,
  };
}
