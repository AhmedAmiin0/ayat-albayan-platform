import { CheckboxFilterField } from '@/components/table-toolbar/fields';
import { withWoman } from '@/features/people/students/list/girls/girls';
import { t } from '@ab/web-kit';
import type { WomanFilterFieldProps } from './WomanFilterField.types';

/** In the filter panel: the girls who need a woman teacher (R-OPEN-02). */
export function WomanFilterField({ value, onChange }: WomanFilterFieldProps) {
  return (
    <div role="group" aria-label={t.genderRule.filterGroup} className="grid gap-1.5">
      <span aria-hidden="true" className="text-xs font-semibold text-ink-2">
        {t.genderRule.filterGroup}
      </span>
      <CheckboxFilterField
        label={t.genderRule.filter}
        checked={value.woman !== undefined}
        onChange={(isOn) => onChange(withWoman(value, isOn))}
      />
    </div>
  );
}
