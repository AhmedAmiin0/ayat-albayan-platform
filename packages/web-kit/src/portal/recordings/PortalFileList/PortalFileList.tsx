import { SectionHeader } from '@ab/web-kit/components/ui/surface/SectionHeader';
import { FileButtons } from '@ab/web-kit/portal/report/FileButtons';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { FileViewer } from '@ab/web-kit/portal/recordings/viewer/FileViewer';
import { FileRow } from './FileRow';
import { Item } from './Item';
import type { Props } from './PortalFileList.types';
import { usePortalFileList } from './use-portal-file-list';

/** The report's PDF first, then the lesson's files; a picture or PDF opens in the page viewer. */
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
          <FileRow
            key={file.id}
            studentId={studentId}
            file={file}
            onOpen={() => setViewing(file.id)}
          />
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
