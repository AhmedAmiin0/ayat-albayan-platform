import { FormAlert, RadioChips, t } from '@ab/web-kit';
import { ColumnFilterText } from '@/components/data-table/ColumnFilterText';
import type { StaffPickerProps } from './StaffPicker.types';
import { useStaffPicker } from './use-staff-picker';

/** One person out of those who work now, found by name; «nobody» is a choice of its own. */
export function StaffPicker(props: StaffPickerProps) {
  const { name, q, setQ, options, chosen, pick, note, error } = useStaffPicker(props);
  return (
    <div className="grid gap-2">
      <span aria-hidden="true" className="text-xs font-semibold text-ink-2">
        {props.legend}
      </span>
      {props.hint !== undefined && <p className="text-xs text-ink-2">{props.hint}</p>}
      <ColumnFilterText
        ariaLabel={t.hr.picker.search}
        placeholder={t.hr.picker.search}
        value={q}
        onChange={setQ}
      />
      <RadioChips
        name={name}
        legend={props.legend}
        legendHidden
        options={options}
        value={chosen}
        onChange={pick}
      />
      <p role="status" className="text-sm text-ink-2 empty:hidden">
        {note}
      </p>
      {error !== null && <FormAlert>{error}</FormAlert>}
    </div>
  );
}
