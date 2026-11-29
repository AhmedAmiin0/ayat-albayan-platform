import { Button, Dialog, FormAlert, t } from '@ab/web-kit';
import { ReceiptField } from '@/features/finance/payments';
import { monthLabel } from '@/features/finance/payouts';
import type { AssistantStatementView } from '@/features/people/assistants/api';
import { errorText } from '@/features/people/assistants/status';
import { PayStatementFields } from './PayStatementFields';
import { usePayStatementDialog } from './use-pay-statement-dialog';

interface Props {
  statement: AssistantStatementView;
  onClose: () => void;
}

/** One request freezes the statement as paid. */
export function PayStatementDialog({ statement, onClose }: Props) {
  const { formId, fields, file, setFile, problem, save, amounts, submit } = usePayStatementDialog(
    statement,
    onClose,
  );
  return (
    <Dialog
      title={t.assistants.statements.payTitle.replace('{assistant}', statement.assistant.name)}
      onClose={onClose}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form={formId} disabled={save.isPending}>
            {save.isPending ? t.earnings.saving : t.finance.confirmPaid}
          </Button>
        </>
      }
    >
      <form id={formId} className="grid gap-4" onSubmit={submit} noValidate>
        <p className="text-sm text-ink-2">
          {t.assistants.statements.payDue
            .replace('{month}', monthLabel(statement.month.slice(0, 7)))
            .replace('{amounts}', amounts)}
        </p>
        <PayStatementFields {...fields} />
        <ReceiptField file={file} onChange={setFile} error={problem} />
        {save.isError && <FormAlert>{errorText(save.error)}</FormAlert>}
      </form>
    </Dialog>
  );
}
