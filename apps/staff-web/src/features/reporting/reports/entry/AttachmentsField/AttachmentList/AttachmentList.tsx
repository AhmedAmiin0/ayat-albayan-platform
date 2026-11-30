import { Button, t } from '@ab/web-kit';
import { fileLabel } from '@/features/reporting/reports/entry/AttachmentsField/file-label';
import type { AttachmentListProps } from './AttachmentList.types';

/** Each file opens from a signed link; it can be removed while the report is editable. */
export function AttachmentList({
  files,
  editable,
  removing,
  onOpen,
  onRemove,
}: AttachmentListProps) {
  if (files.length === 0) return null;
  return (
    <ul className="grid gap-1.5">
      {files.map((f) => (
        <li key={f.id} className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-ink-2">{fileLabel(f)}</span>
          <Button type="button" variant="ghost" size="sm" onClick={() => void onOpen(f.id)}>
            {t.reports.openFile}
          </Button>
          {editable && (
            <Button
              type="button"
              variant="danger-quiet"
              size="sm"
              disabled={removing}
              onClick={() => onRemove(f.id)}
            >
              {t.reports.removeAttachment}
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}
