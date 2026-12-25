import { t } from '@ab/web-kit';
import { whoOptions } from '@/features/people/staff/records/candidates';
import { LoadedSelect } from '@/features/people/staff/records/LoadedSelect';
import type { WhoFieldProps } from './WhoField.types';

/** Whose file it is, by the account they have. */
export function WhoField({ accounts, nobody, value, onChange }: WhoFieldProps) {
  const { people, waiting, failed, retry, chosen } = accounts;
  return (
    <LoadedSelect
      select={{
        label: t.hr.newPerson.who,
        options: whoOptions(people, nobody),
        value: chosen(value) === undefined ? '' : value,
        onChange,
      }}
      waiting={waiting}
      failed={failed}
      failure={t.hr.existing.loadError}
      onRetry={retry}
    />
  );
}
