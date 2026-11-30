import { useMutation } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { t } from '@ab/web-kit';
import { useReportApi } from '@/features/reporting/reports/report-api';
import { attachmentError, refusal } from './attachment-error';
import type { AttachmentsFieldProps, AttachmentsFieldState } from './AttachmentsField.types';

export function useAttachmentsField(props: AttachmentsFieldProps): AttachmentsFieldState {
  const { reportId, onChange } = props;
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
    const why = refusal(file);
    setLocal(why);
    if (why === null) upload.mutate({ id: reportId, file });
    if (input.current) input.current.value = '';
  };
  const open = async (attachmentId: string) => {
    const { url } = await calls.url({ id: reportId, attachmentId });
    window.open(url, '_blank', 'noopener');
  };
  return {
    input,
    uploading: upload.isPending,
    removing: remove.isPending,
    error: attachmentError(local, upload.error ?? remove.error),
    addLabel: props.addLabel ?? t.reports.attach,
    pick,
    open,
    remove: (attachmentId) => remove.mutate({ id: reportId, attachmentId }),
  };
}
