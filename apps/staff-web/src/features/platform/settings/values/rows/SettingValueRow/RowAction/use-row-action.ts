import { t } from '@ab/web-kit';
import { keyItem } from '@/features/platform/settings/values/cells/key-item';
import {
  describeItem,
  settingTarget,
} from '@/features/platform/settings/values/description/row-description';
import { useValues } from '@/features/platform/settings/values/values-context';
import type { RowActionProps } from './RowAction.types';

export function useRowAction({ settingKey, label }: RowActionProps) {
  const api = useValues();
  return {
    canWrite: api.canWrite,
    menuLabel: t.settingsValues.menu.replace('{name}', label),
    items: [describeItem(api, settingTarget(settingKey)), keyItem(settingKey, api.announce)],
  };
}
