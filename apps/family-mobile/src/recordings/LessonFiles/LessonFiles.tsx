import { ErrorLine, InsetGroup, ListRow, PhotoViewer, Section, t } from '@ab/mobile-kit';
import { LessonFileRow } from '@/recordings/LessonFileRow';
import type { LessonFilesProps } from './LessonFiles.types';
import { useLessonFiles } from './use-lesson-files';

/** The report's PDF first, then the files staff shared; a picture opens in the app's viewer. */
export function LessonFiles({ studentId, reportId, files }: LessonFilesProps) {
  const { pdf, open, openFile, title, picture, close } = useLessonFiles({ studentId, files });
  return (
    <Section title={title}>
      <InsetGroup>
        <ListRow
          title={t.lessonFiles.reportPdf}
          subtitle={t.lessonFiles.media.pdf}
          onPress={() => pdf.mutate({ studentId, kind: 'reports', id: reportId })}
        />
        {files.map((file) => (
          <LessonFileRow key={file.id} file={file} studentId={studentId} onOpen={openFile} />
        ))}
      </InsetGroup>
      {pdf.isError || open.isError ? <ErrorLine message={t.lessonFiles.fileFailed} /> : null}
      {picture ? <PhotoViewer uri={picture.uri} label={picture.label} onClose={close} /> : null}
    </Section>
  );
}
