import type { SettingKey } from '@ab/settings';
import { useState } from 'react';
import { useBelowShell, usePhone } from '@ab/web-kit';
import { useValuesView } from '@/features/platform/settings/values/hooks/use-values-view';
import { valueCounts } from '@/features/platform/settings/values/lib/value-rows';
import type { ValuesGroupId } from '@/features/platform/settings/values/lib/value-groups-view';
import type { RowEnv } from '@/features/platform/settings/values/rows/ValueRowView';
import { useValues } from '@/features/platform/settings/values/values-context';
import type { ValuesBodyProps } from './ValuesBody.types';
import { valuesPanels } from './values-panels';

export function useValuesBody({ search, onSearch, loading, failed, custom }: ValuesBodyProps) {
  const api = useValues();
  const phone = usePhone();
  const [sheet, setSheet] = useState<SettingKey | null>(null);
  const view = useValuesView(search);
  const env: RowEnv = { phone, showGroup: view.all, google: view.google, custom, onOpen: setSheet };
  const busy = loading || view.customLoading;
  const hideCounts = loading || failed;
  return {
    api,
    phone,
    chips: useBelowShell(),
    view,
    env,
    busy,
    sheet,
    closeSheet: () => setSheet(null),
    panels: valuesPanels({
      all: view.all,
      rowCount: view.rows.length,
      loading,
      busy,
      failed,
      customFailed: view.customFailed,
    }),
    counts: hideCounts ? undefined : valueCounts(api.settings),
    current: view.all ? null : view.group,
    allCount: view.all ? view.rows.length : undefined,
    clear: () => onSearch(search.group ? { group: search.group } : {}),
    pick: (group: ValuesGroupId) => onSearch({ group }),
    showUnsaved: () => onSearch({ group: view.firstDirtyGroup }),
    setQ: (q: string) => onSearch({ ...search, q }),
    setFilter: (filter: ValuesBodyProps['search']['filter']) => onSearch({ ...search, filter }),
  };
}
