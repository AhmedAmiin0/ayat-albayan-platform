import { Field, Select, t } from '@ab/web-kit';
import { categoryLabel } from '@/features/finance/expenses/api';
import type { CategorySelectProps } from './CategorySelect.types';
import { shownCategories } from './CategorySelect.helpers';

export function CategorySelect(props: CategorySelectProps) {
  const shown = shownCategories(props.categories, props.value);
  return (
    <Field label={t.expenses.category}>
      {(p) => (
        <Select {...p} value={props.value} onChange={(e) => props.onChange(e.target.value)}>
          {shown.map((c) => (
            <option key={c.key} value={c.key}>
              {categoryLabel(props.categories, c.key)}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}
