import { parseAmount } from '@ab/money';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import { receiptProblem } from '@/features/finance/payments/attachments/ReceiptField';
import { amountProblem } from '@/features/finance/payments/record/amount-problem';

/** The receipt file and the receipt and amount errors shown after a submit. */
export function usePaymentChecks(maxBytes: number) {
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [amountError, setAmountError] = useState<string | null>(null);
  const valid = (amount: string) => {
    const bad = receiptProblem(file, maxBytes);
    setProblem(bad && t.payments.error[bad]);
    const amountOk = parseAmount(amount) !== null;
    setAmountError(amountProblem(amountOk, amount));
    return !bad && amountOk;
  };
  return { file, setFile, problem, amountError, valid };
}
