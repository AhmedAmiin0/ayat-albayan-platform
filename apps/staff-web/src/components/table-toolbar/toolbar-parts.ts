import type { DataTableFilters } from '@/components/data-table/data-table-features';
import { clearPanel, controlChips, splitControls } from './controls';
import type { ColumnFilterControl, TableToolbarOptions } from './types';

type ClearKeys = (columnKeys: string[]) => void;

/**
 * «Clear all»: the page's own filters clear first when it has them, then the server filters drop
 * every panel key in one URL change, else each control empties itself.
 */
export function clearAllOf(panel: ColumnFilterControl[], ...owners: (ClearKeys | undefined)[]) {
  const keys = panel.map((c) => c.key);
  const owner = owners.find((clear) => clear !== undefined);
  return (): void => (owner ? owner(keys) : clearPanel(panel));
}

/** The toolbar's parts: the search control, the panel controls, the chips and «clear all». */
export function toolbarParts(
  controls: ColumnFilterControl[],
  options: TableToolbarOptions,
  filters?: DataTableFilters,
) {
  const { search, panel } = splitControls(controls, options.search !== undefined);
  const { extra } = options;
  return {
    search,
    panel,
    chips: [...(extra?.chips ?? []), ...controlChips(panel)],
    clearAll: clearAllOf(panel, extra?.onClearAll, filters?.onClear),
    hasFields: panel.length > 0 || extra !== undefined,
  };
}
