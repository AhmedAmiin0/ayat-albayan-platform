import { Button, Dialog, Field, FilePickButton, FormAlert, Input, t } from '@ab/web-kit';
import type { UploadDialogProps } from './UploadDialog.types';
import { useUploadDialog } from './use-upload-dialog';

const d = t.bookLibrary.uploadDialog;
const PDF = 'application/pdf';

/** A PDF for the library: refused here when it is not a PDF or over books_max_mb. */
export function UploadDialog({ onClose }: UploadDialogProps) {
  const v = useUploadDialog();
  return (
    <Dialog
      title={d.title}
      onClose={onClose}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={onClose}>
            {t.common.close}
          </Button>
          {!v.done && (
            <Button type="button" disabled={v.blocked} aria-busy={v.busy} onClick={v.submit}>
              {d.submit}
            </Button>
          )}
        </>
      }
    >
      <div className="grid gap-4">
        <Field label={d.titleLabel} required>
          {(field) => (
            <Input
              {...field}
              value={v.title}
              maxLength={v.titleMax}
              disabled={v.done}
              onChange={(e) => v.setTitle(e.target.value)}
            />
          )}
        </Field>
        <div className="grid justify-items-start gap-1">
          <FilePickButton label={d.pick} accept={PDF} onFile={v.pick} disabled={v.pickOff} />
          {v.fileName && <span className="text-sm text-ink-2">{v.fileName}</span>}
          <span className="text-xs text-ink-3">{v.hint}</span>
        </div>
        {v.problem && <FormAlert>{v.problem}</FormAlert>}
        <p role="status" aria-live="polite" className="text-sm text-pretty text-ink-2">
          {v.progress}
        </p>
      </div>
    </Dialog>
  );
}
