import { useMutation } from '@tanstack/react-query';
import { useState, type ChangeEvent } from 'react';
import { t, useUploadMaxBytes } from '@ab/web-kit';
import { lessonErrorText } from '@/features/teaching/schedule';
import type { InvoiceDraft } from '@/features/teaching/booking/draft/draft';
import { uploadInvoiceFile } from '@/features/teaching/booking/invoice/api.invoice';
import {
  canShow,
  invoiceMime,
  invoiceProblem,
} from '@/features/teaching/booking/invoice/invoice-file';
import type { InvoiceFieldProps } from './InvoiceField.types';

function useUpload({ requestId, onChange }: InvoiceFieldProps) {
  return useMutation({
    mutationFn: (file: File) => uploadInvoiceFile({ requestId, file }),
    onSuccess: (path, file) =>
      onChange({
        source: 'upload',
        path,
        name: file.name,
        mime: invoiceMime(file),
        preview: canShow(invoiceMime(file)) ? URL.createObjectURL(file) : null,
      }),
  });
}

export function useInvoiceField(props: InvoiceFieldProps) {
  const maxBytes = useUploadMaxBytes();
  const [chat, setChat] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const upload = useUpload(props);

  function pick(file: File | null) {
    if (!file) return;
    const bad = invoiceProblem(file, maxBytes);
    setProblem(bad ? t.booking.error[bad] : null);
    if (bad) return;
    upload.mutate(file);
  }

  // Every way of changing the invoice clears the old upload error with it.
  function settle(next: InvoiceDraft | null) {
    upload.reset();
    setProblem(null);
    props.onChange(next);
  }

  return {
    pending: upload.isPending,
    error: problem ?? (upload.isError ? lessonErrorText(upload.error) : null),
    chatPhone: chat ? props.chatPhone : null,
    onFile: (e: ChangeEvent<HTMLInputElement>) => {
      pick(e.target.files?.[0] ?? null);
      e.target.value = '';
    },
    openChat: () => setChat(true),
    closeChat: () => setChat(false),
    onChatPick: (invoice: InvoiceDraft) => {
      setChat(false);
      settle(invoice);
    },
    onRemove: () => settle(null),
  };
}
