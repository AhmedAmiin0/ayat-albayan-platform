import { t, usePermissions } from '@ab/mobile-kit';
import { linkedAppName, NO_APP, pickerItems, toMetaAppId } from '@/ops/meta-apps/meta-apps-words';
import { useLinkNumberApp, useMetaApps } from '@/ops/meta-apps/use-meta-apps';
import type { NumberAppPickerProps } from './NumberAppPicker.types';

/** Only a Meta number reads its app id, secret, version and token from saved settings. */
const readsMetaApp = (number: NumberAppPickerProps['number']) => number.provider === 'meta';

/** The pick shows at once while its PATCH runs; the refetched number then confirms it. */
export function useNumberAppPicker({ number }: NumberAppPickerProps) {
  const canManage = usePermissions()('numbers.manage');
  const apps = useMetaApps().data ?? [];
  const link = useLinkNumberApp(number.id);
  const chosen = link.isPending ? link.variables : number.meta_app_id;
  return {
    shown: readsMetaApp(number),
    canManage,
    items: pickerItems(apps),
    value: chosen ?? NO_APP,
    line: linkedAppName(apps, number.meta_app_id),
    error: link.isError ? t.metaApps.errors.generic : null,
    choose: (value: string) => link.mutate(toMetaAppId(value)),
  };
}
