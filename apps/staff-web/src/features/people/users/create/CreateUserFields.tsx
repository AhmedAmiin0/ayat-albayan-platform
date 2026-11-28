import { isLinkedRole, type UserRoleOption } from '@ab/shared';
import type { CreateForm } from './create-form';
import { CredentialPicker } from './CredentialPicker';
import { RecordFields } from './RecordFields';
import { keptLink } from './kept-link';
import { RolePicker, type RolePickerProps } from './RolePicker';
import { IdentityFields } from '@/features/people/users/IdentityFields';
import type { FormErrors } from '@/features/people/users/validation';

export interface CreateUserFieldsProps {
  form: CreateForm;
  onChange: (next: CreateForm) => void;
  errors: FormErrors;
  options: readonly UserRoleOption[];
  /** The record came from the page (student profile): it cannot be swapped. */
  lockedLink: boolean;
}

/** The create dialog's fields: identity, role, the linked record, how the password is issued. */
export function CreateUserFields({
  form,
  onChange,
  errors,
  options,
  lockedLink,
}: CreateUserFieldsProps) {
  const set = (patch: Partial<CreateForm>) => onChange({ ...form, ...patch });
  const pickRole: RolePickerProps['onChange'] = (next) =>
    set({ role: next.role, role_id: next.roleId, linked: keptLink(form, next.role) });
  const linkRole = isLinkedRole(form.role) ? form.role : null;
  return (
    <>
      <IdentityFields value={form} errors={errors} autoComplete="off" onChange={set} />
      <RolePicker
        role={form.role}
        roleId={form.role_id}
        options={options}
        disabled={lockedLink}
        onChange={pickRole}
      />
      {linkRole && (
        <RecordFields
          kind={linkRole}
          value={form}
          locked={lockedLink}
          errors={errors}
          onChange={set}
        />
      )}
      <CredentialPicker
        name="create-credential"
        mode={form.credential}
        password={form.password}
        error={errors.password}
        onMode={(credential) => set({ credential })}
        onPassword={(password) => set({ password })}
      />
    </>
  );
}
