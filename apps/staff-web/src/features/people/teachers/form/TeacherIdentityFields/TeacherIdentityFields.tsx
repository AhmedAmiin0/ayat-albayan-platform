import { GENDERS } from '@ab/catalog';
import { Field, Input, Select, t } from '@ab/web-kit';
import type { TeacherIdentityFieldsProps } from './TeacherIdentityFields.types';

/** Arabic and English display names and gender (R-TCH-01). */
export function TeacherIdentityFields({ form, set }: TeacherIdentityFieldsProps) {
  return (
    <>
      <Field label={t.teachers.displayNameAr}>
        {(p) => (
          <Input
            {...p}
            data-autofocus
            required
            value={form.display_name_ar}
            onChange={(e) => set('display_name_ar', e.target.value)}
          />
        )}
      </Field>
      <Field label={t.teachers.displayNameEn}>
        {(p) => (
          <Input
            {...p}
            dir="ltr"
            value={form.display_name_en}
            onChange={(e) => set('display_name_en', e.target.value)}
          />
        )}
      </Field>
      <Field label={t.teachers.gender}>
        {(p) => (
          <Select
            {...p}
            value={form.gender}
            onChange={(e) =>
              set('gender', GENDERS.find((g) => g === e.target.value) ?? form.gender)
            }
          >
            {GENDERS.map((g) => (
              <option key={g} value={g}>
                {t.teachers.genderLabel[g]}
              </option>
            ))}
          </Select>
        )}
      </Field>
    </>
  );
}
