import { STAFF_ROLES } from '@ab/catalog';
import { Field, Input, Select, t } from '@ab/web-kit';
import { baseRoleLabel } from '@/features/people/roles/api';
import type { RoleFieldsProps } from './RoleFields.types';

export function RoleFields({ form, nameError, locked, baseHint, ...on }: RoleFieldsProps) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t.permissions.page.nameAr} required error={nameError}>
          {(p) => (
            <Input {...p} value={form.name_ar} onChange={(e) => on.onNameAr(e.target.value)} />
          )}
        </Field>
        <Field label={t.permissions.page.nameEn}>
          {(p) => (
            <Input
              {...p}
              dir="ltr"
              value={form.name_en}
              onChange={(e) => on.onNameEn(e.target.value)}
            />
          )}
        </Field>
      </div>
      <Field label={t.permissions.page.baseRole} hint={baseHint}>
        {(p) => (
          <Select
            {...p}
            value={form.base_role}
            disabled={locked}
            onChange={(e) => on.onBaseRole(e.target.value)}
          >
            {STAFF_ROLES.map((r) => (
              <option key={r} value={r}>
                {baseRoleLabel(r)}
              </option>
            ))}
          </Select>
        )}
      </Field>
    </>
  );
}
