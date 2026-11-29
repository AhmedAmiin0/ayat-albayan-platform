import { t } from '@ab/mobile-kit';
import { Choice } from '@/users/shared/Choice';
import { RoleFields } from '@/users/edit/RoleFields';
import { TextField } from '@/users/shared/TextField';
import type { UserEditFieldsProps } from './UserEditFields.types';
import { useUserEditFields } from './use-user-edit-fields';

/** Identity, language, zone (picked, never typed) and role; all disabled without users.write. */
export function UserEditFields(props: UserEditFieldsProps) {
  const { set, text, locales, zones } = useUserEditFields(props);
  const { form, errors, options, readOnly, roleLocked } = props;
  const F = t.users.form;
  return (
    <>
      <TextField label={F.fullName} required {...text('full_name')} />
      <TextField
        label={F.email}
        required
        ltr
        {...text('email')}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <TextField label={F.phone} ltr {...text('phone')} keyboardType="phone-pad" />
      <Choice
        label={F.locale}
        items={locales}
        value={form.locale}
        onChange={(locale) => set({ locale })}
      />
      <Choice label={F.tz} items={zones} value={form.tz} onChange={(tz) => set({ tz })} />
      <RoleFields
        form={form}
        onChange={set}
        errors={errors}
        options={options}
        readOnly={readOnly}
        roleLocked={roleLocked}
      />
    </>
  );
}
