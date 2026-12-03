import { SectionHeader } from '@ab/web-kit/components/ui/surface/section-header';
import { Button } from '@ab/web-kit/components/ui/form/Button';
import { fileLine, fileTitle } from '@ab/web-kit/lesson-files/file-words';
import { FileButtons } from '@ab/web-kit/portal/report/FileButtons';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { VoiceNotePlayer } from '@ab/web-kit/portal/recordings/RecordingPlayer';
import { FileViewer } from '@ab/web-kit/portal/recordings/viewer/FileViewer';
import { Item } from './Item';
import type { Props } from './PortalFileList.types';
import { usePortalFileList } from './use-portal-file-list';

/** The report's PDF first; a voice note plays here, a picture or PDF opens in the page viewer. */
export function PortalFileList({ studentId, reportId, files }: Props) {
  const { viewing, setViewing, count } = usePortalFileList({ reportId, files });
  if (count === 0) return null;
  return (
    <section aria-label={t.lessonFiles.title} className="grid gap-2">
      <SectionHeader level={3} title={t.lessonFiles.header.replace('{n}', String(count))} />
      <ul className="grid divide-y divide-rule">
        {reportId && (
          <li className="py-3 first:pt-0">
            <Item
              title={t.lessonFiles.reportPdf}
              action={
                <FileButtons studentId={studentId} files={[{ kind: 'reports', id: reportId }]} />
              }
            />
          </li>
        )}
        {files.map((file) => (
          <li key={file.id} className="grid gap-3 py-3 first:pt-0">
            <Item
              title={fileTitle(file)}
              line={fileLine(file)}
              action={
                file.media === 'audio' ? null : (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setViewing(file.id)}
                  >
                    {t.lessonFiles.open}
                  </Button>
                )
              }
            />
            {file.media === 'audio' && <VoiceNotePlayer studentId={studentId} id={file.id} />}
          </li>
        ))}
      </ul>
      {viewing && (
        <FileViewer
          studentId={studentId}
          files={files}
          openId={viewing}
          onClose={() => setViewing(null)}
        />
      )}
    </section>
  );
}
