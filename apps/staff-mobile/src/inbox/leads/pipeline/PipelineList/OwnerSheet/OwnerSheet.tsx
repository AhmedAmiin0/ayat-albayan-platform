import { FilterPills, Sheet, t } from '@ab/mobile-kit';
import { ownerItems } from './owner-items';
import type { OwnerSheetProps } from './OwnerSheet.types';

/**
 * The owner filter: all, mine, none, then each person; a pick applies at once and closes. On
 * custom pipelines the same sheet picks the pipeline first.
 */
export function OwnerSheet({ pipelines = null, owners = true, ...p }: OwnerSheetProps) {
  const title = pipelines === null ? t.crm.pipeline.owner.label : t.crm.pipeline.picker.label;
  return (
    <Sheet
      open={p.open}
      onClose={p.onClose}
      testID="pipeline-owner-sheet"
      label={title}
      title={title}
      scroll
    >
      {pipelines === null ? null : (
        <FilterPills
          role="radiogroup"
          wrap
          items={pipelines.items}
          value={pipelines.value}
          onChange={pipelines.onPick}
          accessibilityLabel={t.crm.pipeline.picker.label}
        />
      )}
      {owners ? (
        <FilterPills
          role="radiogroup"
          wrap
          items={ownerItems(p.people)}
          value={p.owner}
          onChange={p.onPick}
          accessibilityLabel={t.crm.pipeline.owner.label}
        />
      ) : null}
    </Sheet>
  );
}
