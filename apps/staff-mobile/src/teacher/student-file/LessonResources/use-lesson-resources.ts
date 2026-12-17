import {
  ResourceUploadError,
  uploadLessonResource,
  type ResourceUploadInput,
} from '@ab/client-core';
import type { ChannelPickedFile } from '@ab/mobile-kit';
import { t } from '@ab/mobile-kit';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { uploadSigned } from '@/core/lib/http/upload-slot';
import { useStaffChannelMedia } from '@/student-file';
import { refreshResources, resourcesApi } from './resources-api';
import type { LessonResourcesProps, LessonResourcesView } from './LessonResources.types';

const r = t.teacherLessonPanel.resources;
const deps = { api: resourcesApi, upload: uploadSigned };
const bodyOf = (f: ChannelPickedFile) => ({
  name: f.name,
  mime: f.mime,
  size: f.size,
  body: f.bytes,
});
const problemText = (error: unknown): string =>
  r.problems[error instanceof ResourceUploadError ? error.problem : 'failed'];

/** Her materials on the lesson from the phone's pickers and microphone; each posts a chat card. */
export function useLessonResources({ lessonId }: LessonResourcesProps): LessonResourcesView {
  const client = useQueryClient();
  const media = useStaffChannelMedia();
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
  const fromPicker = (pick: (() => Promise<ChannelPickedFile | null>) | undefined) =>
    pick
      ? () =>
          void pick().then((f) => f && upload.mutate({ lessonId, kind: 'file', file: bodyOf(f) }))
      : null;
  return {
    items: list.data?.items ?? [],
    busy: upload.isPending,
    error: upload.isError ? problemText(upload.error) : null,
    notice,
    pickPdf: fromPicker(media.pickPdf),
    pickPhoto: fromPicker(media.pickPhoto),
    addVoice: (note) =>
      upload.mutate({
        ...{ lessonId, kind: 'voice', title: r.voiceTitle, durationMs: note.durationMs ?? 0 },
        file: bodyOf(note),
      }),
    onLinkAdded: () => void added(),
  };
}
