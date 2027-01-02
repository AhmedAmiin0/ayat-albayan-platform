import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@ab/web-kit';
import { chipIfSet } from '@/components/table-toolbar/fields';
import { departments } from '@/features/people/staff/api';
import { filterFields } from './staff-filters.helpers';
import type { StaffFiltersProps } from './StaffFilters.types';

export function useStaffFilters({
  search,
  onFilter,
}: Pick<StaffFiltersProps, 'search' | 'onFilter'>) {
  const { can } = usePermissions();
  const groups = useQuery({ ...departments, enabled: can('staff.read') || can('settings.read') });
  const fields = filterFields({ search, groups: groups.data?.items, can });
  const chips = fields.flatMap(({ key, label, value, options }) =>
    chipIfSet({
      id: key,
      label,
      value,
      text: options.find((option) => option.value === value)?.label,
      onRemove: () => onFilter({ [key]: undefined }),
    }),
  );
  return { fields, chips };
}
