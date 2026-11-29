import { Button, FormAlert, t } from '@ab/web-kit';
import { SourceField } from '@/features/people/guardians/SourceField';
import { GuardianPhoneField } from './GuardianPhoneField';
import type { GuardianFormProps } from './GuardianForm.types';
import { GuardianText } from './GuardianText';
import { useGuardianForm } from './use-guardian-form';

export function GuardianForm(props: GuardianFormProps) {
  const { values, errors, set, save, submit, failed } = useGuardianForm(props);
  return (
    <form noValidate className="grid gap-x-5 gap-y-4 sm:grid-cols-2" onSubmit={submit}>
      <GuardianText
        label={t.guardians.name}
        error={errors.name}
        value={values.name}
        onChange={(name) => set({ name })}
      />
      <GuardianPhoneField
        value={values.phone}
        error={errors.phone}
        onChange={(phone) => set({ phone })}
      />
      <GuardianText
        label={t.guardians.country}
        hint={t.guardians.countryHint}
        error={errors.country}
        value={values.country}
        onChange={(country) => set({ country })}
      />
      <SourceField value={values.source} onChange={(source) => set({ source })} />
      <div className="sm:col-span-2">
        <GuardianText
          label={t.guardians.notes}
          error={errors.notes}
          value={values.notes}
          onChange={(notes) => set({ notes })}
        />
      </div>
      {save.isError && <FormAlert className="sm:col-span-2">{failed}</FormAlert>}
      <div className="flex flex-wrap justify-end gap-2.5 sm:col-span-2">
        <Button type="button" variant="ghost" onClick={props.onClose}>
          {t.common.cancel}
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? t.common.saving : t.common.save}
        </Button>
      </div>
    </form>
  );
}
