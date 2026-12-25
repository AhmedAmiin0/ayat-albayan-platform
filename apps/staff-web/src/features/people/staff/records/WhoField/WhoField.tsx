import { t } from '@ab/web-kit';
import { LoadedSelect } from '@/features/people/staff/records/LoadedSelect';
import type { WhoFieldProps } from './WhoField.types';
import { useWhoField } from './use-who-field';

/** Whose file it is, by the account they have. */
export function WhoField(props: WhoFieldProps) {
  const select = useWhoField(props);
  const { waiting, failed, retry } = props.accounts;
  return (
    <LoadedSelect
      select={select}
      waiting={waiting}
      failed={failed}
      failure={t.hr.existing.loadError}
      onRetry={retry}
    />
  );
}
