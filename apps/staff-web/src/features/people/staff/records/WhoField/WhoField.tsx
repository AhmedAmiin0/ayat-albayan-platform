import { t } from '@ab/web-kit';
import { LoadedSelect } from '@/features/people/staff/records/LoadedSelect';
import type { WhoFieldProps } from './WhoField.types';
import { whoSelect } from './who-field.helpers';

/** Whose file it is, by the account they have. */
export function WhoField(props: WhoFieldProps) {
  const { waiting, failed, retry } = props.accounts;
  return (
    <LoadedSelect
      select={whoSelect(props)}
      waiting={waiting}
      failed={failed}
      failure={t.hr.existing.loadError}
      onRetry={retry}
    />
  );
}
