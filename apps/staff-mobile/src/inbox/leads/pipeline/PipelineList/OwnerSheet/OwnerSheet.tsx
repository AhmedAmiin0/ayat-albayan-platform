import { FilterPills, type FilterPill, Sheet, t } from '@ab/mobile-kit';
import type { PipelineOwner } from '@ab/shared';
import type { OwnerSheetProps } from './OwnerSheet.types';

const P = t.crm.pipeline.owner;

/** the owner filter: all, mine, none, then each person; a pick applies at once and closes. */
export function OwnerSheet(p: OwnerSheetProps) {
  const items: FilterPill<PipelineOwner>[] = [
    { value: 'all', label: P.all },
    { value: 'mine', label: P.mine },
    { value: 'none', label: P.none },
    ...p.people.map((person) => ({ value: person.id, label: person.name })),
  ];
  return (
    <Sheet
      open={p.open}
      onClose={p.onClose}
      testID="pipeline-owner-sheet"
      label={P.label}
      title={P.label}
      scroll
    >
      <FilterPills
        role="radiogroup"
        wrap
        items={items}
        value={p.owner}
        onChange={p.onPick}
        accessibilityLabel={P.label}
      />
    </Sheet>
  );
}
