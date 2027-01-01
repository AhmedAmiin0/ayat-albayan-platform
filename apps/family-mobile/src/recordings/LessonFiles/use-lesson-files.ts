import { t } from '@ab/mobile-kit';
import { useOpenFile } from '@/report';
import { fileTitle } from '@/recordings/file-text';
import { useOpenLessonFile } from '@/recordings/use-assets';
import { usePicture } from '@/ui';
import type { LessonFilesProps } from './LessonFiles.types';

export function useLessonFiles({
  studentId,
  files,
}: Pick<LessonFilesProps, 'studentId' | 'files'>) {
  const pdf = useOpenFile();
  const { picture, show, close } = usePicture();
  const open = useOpenLessonFile(studentId, show);
  const byId = new Map(files.map((f) => [f.id, { id: f.id, mime: f.mime, title: fileTitle(f) }]));
  const openFile = (fileId: string): void => {
    const file = byId.get(fileId);
    if (!file) return;
    open.mutate(file);
  };
  // The report's PDF is one of the files.
  const title = t.lessonFiles.header.replace('{n}', String(files.length + 1));
  return { pdf, open, openFile, title, picture, close };
}
