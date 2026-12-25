import { downloadName } from '@ab/client-core';
import { fileTitle } from '@ab/web-kit/lesson-files/file-words';
import { useSaveLessonFile } from '@ab/web-kit/portal/recordings/use-recordings';
import type { SaveFileButtonProps } from './SaveFileButton.types';

export function useSaveFileButton({ studentId, file }: SaveFileButtonProps) {
  const save = useSaveLessonFile(studentId);
  const name = downloadName({ title: fileTitle(file), mime: file.mime });
  const download = () => save.mutate({ fileId: file.id, name });
  return { failed: save.isError, pending: save.isPending, download };
}
