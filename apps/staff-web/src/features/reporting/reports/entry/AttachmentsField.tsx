import { ATTACHMENT_MIMES, attachmentUploadSchema, type ReportAttachmentView } from '@ab/shared';
import { useMutation } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { Button, FormAlert, openAfter, t } from '@ab/web-kit';
import { ConfirmDialog } from '@/features/finance/payments';
import { reportErrorText } from '@/features/reporting/reports/api';
import { useReportApi } from '@/features/reporting/reports/report-api';

export interface AttachmentsFieldProps {
  reportId: string;
  files: ReportAttachmentView[];
  onChange: (next: (files: ReportAttachmentView[]) => ReportAttachmentView[]) => void;
  /** canEditReport: adding and removing close with the edit window. */
  editable: boolean;
  addLabel?: string;
}

/** File kind and its size in MB (one decimal, Western digits). */
export function fileLabel(file: Pick<ReportAttachmentView, 'mime' | 'size'>): string {
  const kind = file.mime === 'application/pdf' ? 'pdf' : file.mime.startsWith('audio/') ? 'audio' : 'image';
  const mb = t.reports.sizeMb.replace('{n}', Math.max(0.1, file.size / 1_048_576).toFixed(1));
  return `${t.reports.fileKind[kind]} · ${mb}`;
}

/** Optional attachments (R-REP-02): signed upload to Storage, then registered on the report. */
export function AttachmentsField({
  reportId,
  files,
  onChange,
  editable,
  addLabel = t.reports.attach,
}: AttachmentsFieldProps) {
  const { files: calls } = useReportApi();
  const input = useRef<HTMLInputElement>(null);
  const [local, setLocal] = useState<string | null>(null);
  const upload = useMutation({
    mutationFn: calls.upload,
    onSuccess: (file) => onChange((list) => [...list, file]),
  });
  const remove = useMutation({
    mutationFn: calls.remove,
    onSuccess: (_v, { attachmentId }) =>
      onChange((list) => list.filter((f) => f.id !== attachmentId)),
  });
  const pick = (file: File | undefined) => {
    if (!file) return;
    const check = attachmentUploadSchema.safeParse({ mime: file.type, size: file.size });
    setLocal(check.success ? null : (check.error.issues[0]?.message ?? 'attachment_type'));
    if (check.success) upload.mutate({ id: reportId, file });
    if (input.current) input.current.value = '';
  };
  // The tab opens inside the tap (a phone blocks one opened after the await), then takes the link.
  const open = useMutation({
    mutationFn: (attachmentId: string) =>
      openAfter(async () => (await calls.url({ id: reportId, attachmentId })).url),
  });
  const [asking, setAsking] = useState<ReportAttachmentView | null>(null);
  const error = local
    ? (t.reports.error as Record<string, string>)[local]
    : (upload.error ?? open.error);

  return (
    <section aria-label={t.reports.attachments} className="grid gap-2">
      <h3 className="text-sm font-semibold text-ink-2">{t.reports.attachments}</h3>
      {files.length > 0 && (
        <ul className="grid gap-1.5">
          {files.map((f) => (
            <li key={f.id} className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-ink-2">{fileLabel(f)}</span>
              <Button type="button" variant="ghost" size="sm" onClick={() => open.mutate(f.id)}>
                {t.reports.openFile}
              </Button>
              {editable && (
                <Button type="button" variant="danger-quiet" size="sm" onClick={() => setAsking(f)}>
                  {t.reports.removeAttachment}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {editable && (
        <div className="flex flex-wrap items-center gap-3">
          <input ref={input} type="file" accept={ATTACHMENT_MIMES.join(',')} className="sr-only" tabIndex={-1} onChange={(e) => pick(e.target.files?.[0])} />
          <Button type="button" variant="secondary" disabled={upload.isPending} onClick={() => input.current?.click()}>
            {upload.isPending ? t.reports.uploading : addLabel}
          </Button>
          <span className="text-xs text-ink-3">{t.reports.attachmentHint}</span>
        </div>
      )}
      {error && <FormAlert>{typeof error === 'string' ? error : reportErrorText(error)}</FormAlert>}
      {asking && (
        <ConfirmDialog
          title={t.reports.removeAttachmentConfirm}
          confirmLabel={t.reports.removeAttachment}
          pending={remove.isPending}
          error={remove.error ? reportErrorText(remove.error) : null}
          onConfirm={() =>
            remove.mutate(
              { id: reportId, attachmentId: asking.id },
              { onSuccess: () => setAsking(null) },
            )
          }
          onClose={() => setAsking(null)}
        >
          <p className="text-sm text-ink-2">
            {t.reports.removeAttachmentBody.replace('{file}', fileLabel(asking))}
          </p>
        </ConfirmDialog>
      )}
    </section>
  );
}
