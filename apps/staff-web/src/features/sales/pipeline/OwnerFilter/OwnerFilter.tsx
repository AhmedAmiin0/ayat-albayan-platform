import { t } from '@ab/web-kit';
import { OptionSelect } from '@/features/messaging/contacts';
import type { OwnerFilterProps } from './OwnerFilter.types';
import { ownerOf, ownerOptions } from './owner-filter.helpers';

/** The owner filter: all, mine, no owner or a person; a long name never widens the header. */
export function OwnerFilter({ owner, owners, onChange }: OwnerFilterProps) {
  const options = ownerOptions(owners);
  return (
    <OptionSelect
      label={t.crm.pipeline.owner.label}
      options={options}
      value={owner}
      onChange={(value) => onChange(ownerOf(value))}
    />
  );
}
