import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { z } from 'zod';
import { useUploadMaxBytes } from '@/core/lib/query/public-config';
import { pickReceipt, type Receipt, type ReceiptSource } from './receipt';
import { receiptProblemSchema, type ReceiptProblem } from './receipt-problem.schemas';

const textsSchema = z.record(receiptProblemSchema, z.string()).readonly();

/** Read when it is said: the admins' own words reach `t` after this file is loaded. */
const problemTexts = (tooLarge: string) =>
  textsSchema.decode({ not_pdf: t.payments.mobile.notPdf, too_large: tooLarge });

/** A file over the bucket's limit, or no real PDF, is refused here and never reaches the form. */
export function useReceiptPick(tooLarge: string, onPicked: (receipt: Receipt) => void) {
  const [error, setError] = useState<string>();
  const maxBytes = useUploadMaxBytes();
  const onRefused = (problem: ReceiptProblem) => setError(problemTexts(tooLarge)[problem]);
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
