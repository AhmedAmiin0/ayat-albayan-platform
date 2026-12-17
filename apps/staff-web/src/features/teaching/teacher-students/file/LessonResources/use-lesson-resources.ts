import {
  ResourceUploadError,
  uploadLessonResource,
  type ResourceUploadInput,
} from '@ab/client-core';
import { LESSON_RESOURCE_MIMES } from '@ab/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { t } from '@ab/web-kit';
import { uploadSigned } from '@/lib/storage/upload-slot';
import { refreshResources, resourcesApi } from './resources-api';
import type { LessonResourcesProps, LessonResourcesView } from './LessonResources.types';

const r = t.teacherLessonPanel.resources;
const deps = { api: resourcesApi, upload: uploadSigned };

const problemText = (error: unknown): string =>
  r.problems[error instanceof ResourceUploadError ? error.problem : 'failed'];

/** Her materials on the lesson: the list, a file, a voice note; each posts a card to the chat. */
export function useLessonResources({ lessonId }: LessonResourcesProps): LessonResourcesView {
  const client = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const list = useQuery(resourcesApi.teacherListQuery(lessonId));
  const added = async () => {
    setNotice(r.added);
    await refreshResources(client, lessonId);
  };
  const upload = useMutation({
    mutationFn: (input: ResourceUploadInput) => uploadLessonResource(deps, input),
    onMutate: () => setNotice(null),
    onSuccess: added,
  });
  return {
    words: r,
    headingId: useId(),
    items: list.data?.items ?? [],
    loading: list.isPending,
    busy: upload.isPending,
    error: upload.isError ? problemText(upload.error) : null,
    notice,
    accept: LESSON_RESOURCE_MIMES.join(','),
    addFile: (file) =>
      upload.mutate({ lessonId, kind: 'file', file: { ...fileOf(file), body: file } }),
    addVoice: (note) =>
      upload.mutate({
        ...{ lessonId, kind: 'voice', title: r.voiceTitle, durationMs: note.durationMs ?? 0 },
        file: { name: note.name, mime: note.mime, size: note.size, body: note.bytes },
      }),
    onLinkAdded: () => void added(),
  };
}

const fileOf = (file: File) => ({ name: file.name, mime: file.type, size: file.size });
