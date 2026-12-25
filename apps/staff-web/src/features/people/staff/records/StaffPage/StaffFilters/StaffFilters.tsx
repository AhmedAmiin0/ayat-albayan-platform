import { t } from '@ab/web-kit';
import { ColumnFilterText } from '@/components/data-table/ColumnFilterText';
import { SelectFilterField } from '@/components/table-toolbar/fields';
import { TableToolbar } from '@/components/table-toolbar/TableToolbar';
import { QuickFilters } from './QuickFilters';
import { NO_FILTERS } from './staff-filters.helpers';
import type { StaffFiltersProps } from './StaffFilters.types';
import { useStaffFilters } from './use-staff-filters';

export function StaffFilters({ search, counts, onFilter }: StaffFiltersProps) {
  const { fields, chips } = useStaffFilters({ search, onFilter });
  return (
    <TableToolbar
      search={
        <ColumnFilterText
          ariaLabel={t.hr.list.search}
          placeholder={t.hr.list.search}
          value={search.q ?? ''}
          onChange={(q) => onFilter({ q })}
        />
      }
      fields={fields.map(({ key, ...field }) => (
        <SelectFilterField key={key} {...field} onChange={(value) => onFilter({ [key]: value })} />
      ))}
      chips={chips}
      onClearAll={() => onFilter(NO_FILTERS)}
      end={counts && <QuickFilters search={search} counts={counts} onFilter={onFilter} />}
    />
  );
}
