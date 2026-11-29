import type { PaymentMethod } from '@ab/catalog';
import { useId, useState, type SubmitEvent } from 'react';
import { t, useUploadMaxBytes } from '@ab/web-kit';
import { paidAtDay, receiptProblem } from '@/features/finance/payments';
import { moneyText } from '@/features/finance/subscriptions';
import type { AssistantStatementView } from '@/features/people/assistants/api';
import { usePayStatement } from './use-pay-statement';

export function usePayStatementDialog(statement: AssistantStatementView, onClose: () => void) {
  const formId = useId();
  const maxBytes = useUploadMaxBytes();
  const [day, setDay] = useState(paidAtDay());
  const [method, setMethod] = useState<PaymentMethod>('bank');
  const [note, setNote] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const save = usePayStatement(statement.id, statement.assistant.id, onClose);
  const amounts = Object.entries(statement.totals)
    .map(([c, v]) => moneyText(v.total, c))
    .join(t.common.listSeparator);
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const bad = receiptProblem(file, maxBytes);
    setProblem(bad && t.payments.error[bad]);
    if (!bad) save.mutate({ day, method, note, file });
  };
  const fields = { method, setMethod, day, setDay, note, setNote };
  return { formId, fields, file, setFile, problem, save, amounts, submit };
}
