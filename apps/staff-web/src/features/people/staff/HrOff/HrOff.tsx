import { FormAlert, QueryState, t } from '@ab/web-kit';
import { useHrOff } from './use-hr-off';

/**
 * What an address of the staff module shows while its part is off or the right is missing. Opened
 * after a reload the settings are still on their way, and only the wait is shown.
 */
export function HrOff() {
  const settings = useHrOff();
  return (
    <QueryState query={settings} rows={6}>
      {() => <FormAlert>{t.common.notFound}</FormAlert>}
    </QueryState>
  );
}
