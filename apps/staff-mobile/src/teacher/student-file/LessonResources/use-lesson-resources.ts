import { uploadProblem } from '@ab/client-core';
import { t, type ChannelPickedFile } from '@ab/mobile-kit';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useStaffChannelMedia } from '@/student-file';
import { resourcesApi, resourceWrites } from './resources-api';
import type { LessonResourcesProps, LessonResourcesView } from './LessonResources.types';

const r = t.teacherLessonPanel.resources;
const fileOf = (f: ChannelPickedFile) => ({
  name: f.name,
  mime: f.mime,
  size: f.size,
  body: f.bytes,
});
type Pick = (() => Promise<ChannelPickedFile | null>) | undefined;

/** Her materials on the lesson from the phone's pickers and microphone; each posts a chat card. */
export function useLessonResources({ lessonId }: LessonResourcesProps): LessonResourcesView {
  const media = useStaffChannelMedia();
  const [notice, setNotice] = useState<string | null>(null);
  const { data } = useQuery(resourcesApi.teacherListQuery(lessonId));
  const upload = useMutation({
    ...resourceWrites(useQueryClient()).upload,
    onMutate: () => setNotice(null),
  });
  const done = { onSuccess: () => setNotice(r.added) };
  const picked = (f: ChannelPickedFile | null) => {
    if (f) upload.mutate({ lessonId, kind: 'file', file: fileOf(f) }, done);
  };
  const fromPicker = (pick: Pick) => (pick ? () => void pick().then(picked) : null);
  return {
    items: data?.items ?? [],
    busy: upload.isPending,
    error: upload.isError ? r.problems[uploadProblem(upload.error)] : null,
    notice,
    pickPdf: fromPicker(media.pickPdf),
    pickPhoto: fromPicker(media.pickPhoto),
    addVoice: (note) => {
      const voice = { title: r.voiceTitle, durationMs: note.durationMs ?? 0 };
      upload.mutate({ lessonId, kind: 'voice', ...voice, file: fileOf(note) }, done);
    },
    onLinkAdded: () => setNotice(r.added),
  };
}
