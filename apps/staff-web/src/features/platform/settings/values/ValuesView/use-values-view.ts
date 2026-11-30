import { SETTING_DEFAULTS } from '@ab/settings';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { settingText } from '@/components/settings/search/setting-text';
import { usePermissions } from '@ab/web-kit';
import { useCustomValues } from '@/features/platform/custom-config';
import { useConfigEntries } from '@/lib/settings/config-entries-api';
import { settingsQuery } from '@/lib/settings/settings-api';
import { settingsMetaQuery } from '@/features/platform/settings/settings-meta-api';
import type { DescribeTarget } from '@/features/platform/settings/values/description/describe-target';
import { useDescribeRights } from '@/features/platform/settings/values/description/use-describe-rights';
import { useValuesController } from '@/features/platform/settings/values/hooks/use-values-controller';

export function useValuesView() {
  const settings = useQuery(settingsQuery);
  const meta = useQuery(settingsMetaQuery);
  const entries = useConfigEntries();
  const canWrite = usePermissions().can('settings.write');
  const [describing, setDescribing] = useState<DescribeTarget | null>(null);
  const [customNote, setCustomNote] = useState<string | null>(null);
  const custom = useCustomValues(setCustomNote);
  const ctl = useValuesController({
    settings: settings.data ?? SETTING_DEFAULTS,
    meta: meta.data ?? {},
    canWrite,
    entries,
    describe: setDescribing,
  });
  return {
    ctl,
    custom,
    rights: useDescribeRights(),
    loading: settings.isPending,
    failed: settings.isError,
    retry: () => void settings.refetch(),
    describing,
    stopDescribing: () => setDescribing(null),
    customNote,
    dismissCustomNote: () => setCustomNote(null),
    dirtyNames: ctl.api.drafts.dirtyKeys().map((k) => settingText(k).label),
  };
}
