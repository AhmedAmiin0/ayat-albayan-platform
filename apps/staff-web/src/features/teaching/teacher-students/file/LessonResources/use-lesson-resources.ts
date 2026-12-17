import { uploadProblem, type ResourceUploadInput } from '@ab/client-core';
import { LESSON_RESOURCE_MIMES } from '@ab/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { t } from '@ab/web-kit';
import { resourcesApi, resourceWrites } from './resources-api';
import type { LessonResourcesProps, LessonResourcesView } from './LessonResources.types';

const r = t.teacherLessonPanel.resources;

/** Her materials on the lesson: the list, a file, a voice note; each posts a card to the chat. */
export function useLessonResources({ lessonId }: LessonResourcesProps): LessonResourcesView {
  const client = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const list = useQuery(resourcesApi.teacherListQuery(lessonId));
  const writes = resourceWrites(client);
  const upload = useMutation({ ...writes.upload, onMutate: () => setNotice(null) });
  const send = (input: ResourceUploadInput) =>
    upload.mutate(input, { onSuccess: () => setNotice(r.added) });
  return {
    words: r,
    headingId: useId(),
    items: list.data?.items ?? [],
    loading: list.isPending,
    busy: upload.isPending,
    error: upload.isError ? r.problems[uploadProblem(upload.error)] : null,
    notice,
    accept: LESSON_RESOURCE_MIMES.join(','),
    addFile: (file) =>
      send({
        ...{ lessonId, kind: 'file' },
        file: { name: file.name, mime: file.type, size: file.size, body: file },
      }),
    addVoice: (note) =>
      send({
        ...{ lessonId, kind: 'voice', title: r.voiceTitle, durationMs: note.durationMs ?? 0 },
        file: { name: note.name, mime: note.mime, size: note.size, body: note.bytes },
      }),
    onLinkAdded: () => setNotice(r.added),
  };
}
