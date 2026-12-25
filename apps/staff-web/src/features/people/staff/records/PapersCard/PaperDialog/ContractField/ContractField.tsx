import { t, WarnLine } from '@ab/web-kit';
import { SelectFilterField as SelectField } from '@/components/table-toolbar/fields';
import { contractOptions } from '@/features/people/staff/records/PapersCard/PaperDialog/paper-dialog.helpers';
import type { ContractFieldProps } from './ContractField.types';

/** The contract a paper belongs to: its last day is the contract's, so no other is asked for. */
export function ContractField({ contracts, value, onChange }: ContractFieldProps) {
  if (contracts.length === 0) return <WarnLine message={t.hr.file.papers.form.contractNone} />;
  return (
    <div className="grid gap-1.5">
      <SelectField
        label={t.hr.file.papers.form.contract}
        options={contractOptions(contracts)}
        value={value}
        onChange={onChange}
      />
      <p className="text-xs text-ink-2">{t.hr.file.papers.form.contractHint}</p>
    </div>
  );
}
