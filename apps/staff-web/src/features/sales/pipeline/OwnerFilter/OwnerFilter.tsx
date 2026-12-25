import { Label, t } from '@ab/web-kit';
import { OptionSelect } from '@/features/messaging/contacts';
import type { OwnerFilterProps } from './OwnerFilter.types';
import { ownerOf, ownerOptions } from './owner-filter.helpers';

/**
 * The owner filter with its visible label (spoken only under 768 px, where room is short): all,
 * mine, no owner or a person; a long name never widens the row.
 */
export function OwnerFilter({ owner, owners, onChange }: OwnerFilterProps) {
  const options = ownerOptions(owners);
  const id = 'pipeline-owner';
  return (
    <div className="flex min-w-0 max-w-48 items-center gap-2 md:max-w-64">
      <Label htmlFor={id} className="shrink-0 max-md:sr-only">
        {t.crm.pipeline.owner.label}
      </Label>
      <OptionSelect
        id={id}
        label={t.crm.pipeline.owner.label}
        options={options}
        value={owner}
        onChange={(value) => onChange(ownerOf(value))}
      />
    </div>
  );
}
