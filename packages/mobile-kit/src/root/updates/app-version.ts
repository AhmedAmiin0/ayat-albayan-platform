import Constants from 'expo-constants';
import { t } from '../../lib/i18n/i18n';

/** «Version 0.8.0» for the family account screen's footer. */
export const versionLine = (): string =>
  t.portal.app.account.version.replace('{v}', Constants.expoConfig?.version ?? '');
