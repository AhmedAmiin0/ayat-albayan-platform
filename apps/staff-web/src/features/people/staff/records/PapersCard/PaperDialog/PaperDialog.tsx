import { formErrorText } from '@ab/web-kit';
import { SelectFilterField as SelectField } from '@/components/table-toolbar/fields';
import { LAST_DAY } from '@/features/people/staff/records/PapersCard/paper-fields';
import { ReplacesField } from '@/features/people/staff/records/PapersCard/ReplacesField';
import { StaffFormDialog } from '@/features/people/staff/StaffFormDialog';
import { ContractField } from './ContractField';
import { fileProblem, PAPER_MESSAGES, TITLE } from './paper-dialog.helpers';
import type { PaperDialogProps } from './PaperDialog.types';
import { PaperFileField } from './PaperFileField';
import { usePaperDialog } from './use-paper-dialog';

/** A paper the office adds: it is accepted at once (docs/81 §6). */
export function PaperDialog(props: PaperDialogProps) {
  const v = usePaperDialog(props);
  const { form } = v;
  return (
    <StaffFormDialog form={form} {...v.dialog} onClose={props.onClose}>
      <form.AppField name="kind_id">
        {(f) => <SelectField {...v.kind} value={f.state.value} onChange={v.pickKind} />}
      </form.AppField>
      <form.AppField name="file">
        {(f) => (
          <PaperFileField
            file={f.state.value}
            error={fileProblem(f.state.value) ?? formErrorText(f.state.meta.errors, PAPER_MESSAGES)}
            onPick={f.handleChange}
          />
        )}
      </form.AppField>
      <form.AppField name="title">{(f) => <f.TextField {...TITLE} />}</form.AppField>
      <form.Subscribe selector={(s) => v.ofContract(s.values)}>
        {(ofContract) =>
          ofContract ? (
            <form.AppField name="contract_id">
              {(f) => (
                <ContractField
                  contracts={v.contracts}
                  value={f.state.value}
                  onChange={f.handleChange}
                />
              )}
            </form.AppField>
          ) : (
            <form.AppField name="valid_until">{(f) => <f.TextField {...LAST_DAY} />}</form.AppField>
          )
        }
      </form.Subscribe>
      <form.Subscribe selector={(s) => v.olderOf(s.values)}>
        {(older) => (
          <form.AppField name="replaces">
            {(f) => <ReplacesField older={older} value={f.state.value} onChange={f.handleChange} />}
          </form.AppField>
        )}
      </form.Subscribe>
    </StaffFormDialog>
  );
}
