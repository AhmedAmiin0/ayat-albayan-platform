import { useQuery } from '@tanstack/react-query';
import { metaAppsQuery } from '@/features/messaging/numbers/meta-apps/meta-apps-api';
import { pickerOptions } from './meta-app-picker.helpers';

export function useMetaAppPicker() {
  const apps = useQuery(metaAppsQuery);
  return { options: pickerOptions(apps.data) };
}
