import { Label, Select, t } from '@ab/web-kit';
import { useLeadSortSelect } from './use-lead-sort-select';
import type { LeadSortSelectProps } from './LeadSortSelect.types';

/** The order is always in view beside the filters, never inside them (UX-10). */
export function LeadSortSelect(props: LeadSortSelectProps) {
  const { id, value, choices, onChange } = useLeadSortSelect(props);
  return (
    <div className="flex items-center gap-2">
      <Label htmlFor={id} className="shrink-0">
        {t.leads.sortBy}
      </Label>
      <Select id={id} value={value} onChange={onChange}>
        {choices.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </Select>
    </div>
  );
}
