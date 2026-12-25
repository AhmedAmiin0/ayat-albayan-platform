import { FilterPills, Sheet, t } from '@ab/mobile-kit';
import { ownerItems } from './owner-items';
import type { OwnerSheetProps } from './OwnerSheet.types';

/** The owner filter: all, mine, none, then each person; a pick applies at once and closes. */
export function OwnerSheet(p: OwnerSheetProps) {
  return (
    <Sheet
      open={p.open}
      onClose={p.onClose}
      testID="pipeline-owner-sheet"
      label={t.crm.pipeline.owner.label}
      title={t.crm.pipeline.owner.label}
      scroll
    >
      <FilterPills
        role="radiogroup"
        wrap
        items={ownerItems(p.people)}
        value={p.owner}
        onChange={p.onPick}
        accessibilityLabel={t.crm.pipeline.owner.label}
      />
    </Sheet>
  );
}
