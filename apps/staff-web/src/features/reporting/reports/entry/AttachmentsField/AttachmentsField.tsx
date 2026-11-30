import { ATTACHMENT_MIMES } from '@ab/shared';
import { Button, FormAlert, t } from '@ab/web-kit';
import { AttachmentList } from './AttachmentList';
import type { AttachmentsFieldProps } from './AttachmentsField.types';
import { useAttachmentsField } from './use-attachments-field';

/** Optional attachments (R-REP-02): signed upload to Storage, then registered on the report. */
export function AttachmentsField(props: AttachmentsFieldProps) {
  const { input, uploading, removing, error, pick, open, remove } = useAttachmentsField(props);
  const { files, editable, addLabel = t.reports.attach } = props;
  return (
    <section aria-label={t.reports.attachments} className="grid gap-2">
      <h3 className="text-sm font-semibold text-ink-2">{t.reports.attachments}</h3>
      <AttachmentList
        files={files}
        editable={editable}
        removing={removing}
        onOpen={open}
        onRemove={remove}
      />
      {editable && (
        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={input}
            type="file"
            accept={ATTACHMENT_MIMES.join(',')}
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => pick(e.target.files?.[0])}
          />
          <Button
            type="button"
            variant="secondary"
            disabled={uploading}
            onClick={() => input.current?.click()}
          >
            {uploading ? t.reports.uploading : addLabel}
          </Button>
          <span className="text-xs text-ink-3">{t.reports.attachmentHint}</span>
        </div>
      )}
      {error && <FormAlert>{error}</FormAlert>}
    </section>
  );
}
