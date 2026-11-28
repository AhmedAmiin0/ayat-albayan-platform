import type { UserRoleOption } from '@ab/shared';
import { Field, Select, TimeZoneSelect, t } from '@ab/web-kit';
import type { EditForm } from './edit-form';
import { RoleFields } from './RoleFields';
import { IdentityFields } from '@/features/people/users/IdentityFields';
import type { FormErrors } from '@/features/people/users/validation';

const F = t.users.form;

export interface UserEditFieldsProps {
  form: EditForm;
  onChange: (next: EditForm) => void;
  errors: FormErrors;
  options: readonly UserRoleOption[];
  readOnly: boolean;
  /** A linked login, or one of a record-backed role, keeps its role (API: role_change_linked). */
  roleLocked: boolean;
}

/** Identity, language, zone and role; all disabled without users.write. */
export function UserEditFields({
  form,
  onChange,
  errors,
  options,
  readOnly,
  roleLocked,
}: UserEditFieldsProps) {
  const set = (patch: Partial<EditForm>) => onChange({ ...form, ...patch });
  return (
    <>
      <IdentityFields value={form} errors={errors} disabled={readOnly} onChange={set} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={F.locale}>
          {(p) => (
            <Select
              {...p}
              disabled={readOnly}
              value={form.locale}
              onChange={(e) => set({ locale: e.target.value === 'en' ? 'en' : 'ar' })}
            >
              <option value="ar">{t.language.ar}</option>
              <option value="en">{t.language.en}</option>
            </Select>
          )}
        </Field>
        <Field label={F.tz}>
          {(p) => (
            <TimeZoneSelect
              {...p}
              disabled={readOnly}
              value={form.tz}
              onValue={(tz) => set({ tz })}
            />
          )}
        </Field>
      </div>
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
