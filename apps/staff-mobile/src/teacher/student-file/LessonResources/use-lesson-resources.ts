import {
  resourceProblem,
  ResourceUploadError,
  uploadProblem,
  type ChannelFileFields,
} from '@ab/client-core';
import { t, useOnePick, type ChannelMediaPort, type ChannelPickedFile } from '@ab/mobile-kit';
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
type Pick = ChannelMediaPort['pickPdf'];

const check = (file: ChannelFileFields) => {
  const problem = resourceProblem({ kind: 'file', ...file });
  if (problem) throw new ResourceUploadError(problem);
};

/** Her materials on the lesson from the phone's pickers and microphone; each posts a chat card. */
export function useLessonResources({ lessonId }: LessonResourcesProps): LessonResourcesView {
  const media = useStaffChannelMedia();
  const onePick = useOnePick();
  const [notice, setNotice] = useState<string | null>(null);
  const [pickError, setPickError] = useState<unknown>(null);
  const clear = () => {
    setNotice(null);
    setPickError(null);
  };
  const { data } = useQuery(resourcesApi.teacherListQuery(lessonId));
  const upload = useMutation({
    ...resourceWrites(useQueryClient()).upload,
    onMutate: clear,
  });
  const done = { onSuccess: () => setNotice(r.added) };
  const addFile = (f: ChannelPickedFile) =>
    upload.mutate({ lessonId, kind: 'file', file: fileOf(f) }, done);
  const addVoice = (note: ChannelPickedFile) => {
    const voice = { title: r.voiceTitle, durationMs: note.durationMs ?? 0 };
    upload.mutate({ lessonId, kind: 'voice', ...voice, file: fileOf(note) }, done);
  };
  const open = (pick: NonNullable<Pick>, add: (f: ChannelPickedFile) => void) => {
    clear();
    upload.reset();
    return pick(check).then((f) => {
      if (f) add(f);
    }, setPickError);
  };
  // Pickers only: a finished voice note must never be dropped because a picker is still open.
  const fromPicker = (pick: Pick) => (pick ? () => onePick(() => open(pick, addFile)) : null);
  const problem = pickError ?? upload.error;
  return {
    items: data?.items ?? [],
    busy: upload.isPending,
    error: problem ? r.problems[uploadProblem(problem)] : null,
    notice,
    pickPdf: fromPicker(media.pickPdf),
    pickPhoto: fromPicker(media.pickPhoto),
    addVoice: (note) => void open(note, addVoice),
    onLinkAdded: () => setNotice(r.added),
  };
}
