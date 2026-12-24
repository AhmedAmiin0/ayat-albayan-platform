import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { useUploadMaxBytes } from '@/core/lib/query/public-config';
import type { ReceiptProblem } from './pick-rules.types';
import { pickReceipt, type Receipt, type ReceiptSource } from './receipt';

/** A file over the bucket's limit, or no real PDF, is refused here and never reaches the form. */
export function useReceiptPick(tooLarge: string, onPicked: (receipt: Receipt) => void) {
  const [error, setError] = useState<string>();
  const maxBytes = useUploadMaxBytes();
  const texts: Record<ReceiptProblem, string> = {
    not_pdf: t.payments.mobile.notPdf,
    too_large: tooLarge,
  };
  const onRefused = (problem: ReceiptProblem) => setError(texts[problem]);
  const take = (picked: Receipt) =>
    picked.size > maxBytes ? onRefused('too_large') : onPicked(picked);

  const pick = async (source: ReceiptSource) => {
    setError(undefined);
    try {
      const picked = await pickReceipt(source, { maxBytes, onRefused });
      if (picked) take(picked);
    } catch {
      setError(t.common.error);
    }
  };
  return { error, pick: (source: ReceiptSource) => void pick(source) };
}
