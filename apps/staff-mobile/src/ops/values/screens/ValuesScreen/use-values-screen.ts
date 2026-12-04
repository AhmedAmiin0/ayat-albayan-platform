import type { SettingKey } from '@ab/settings';
import { useState } from 'react';
import { useHolds, useIsAdmin, usePermissions, t } from '@ab/mobile-kit';
import { useSettings } from '@/ops/settings/use-settings';
import { GOOGLE_GROUP } from '@/ops/values/lib/google-values';
import { useConfigMeta } from '@/ops/values/hooks/use-save-value';
import { GROUP_IDS, groupKeys, groupLabel } from '@/ops/values/lib/value-groups';
import type { Chip, ChipItem } from './ValuesScreen.types';

/** Google sync appears only for admins who may read its status. */
function useChips(): ChipItem[] {
  const holds = useHolds('settings.read');
  const admin = useIsAdmin();
  const google = holds && admin;
  const items: ChipItem[] = GROUP_IDS.map((id) => ({
    value: id,
    label: groupLabel(id),
    count: groupKeys(id).length,
  }));
  return google
    ? [...items, { value: GOOGLE_GROUP, label: t.mobileValues.groups.google, count: 3 }]
    : items;
}

export function useValuesScreen() {
  const query = useSettings();
  const meta = useConfigMeta().data?.meta;
  const canWrite = usePermissions()('settings.write');
  const chips = useChips();
  const [group, setGroup] = useState<Chip>('schedule');
  const [open, setOpen] = useState<SettingKey | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const pickGroup = (id: Chip) => {
    setGroup(id);
    setNotice(null);
  };
  return {
    settings: query.data,
    isError: query.isError,
    retry: () => void query.refetch(),
    meta,
    canWrite,
    chips,
    group,
    pickGroup,
    open,
    setOpen,
    close: () => setOpen(null),
    notice,
    setNotice,
    saved: () => setNotice(t.config.custom.saved),
  };
}
