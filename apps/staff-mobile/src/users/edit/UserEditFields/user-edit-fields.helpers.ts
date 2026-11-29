import { tzChoices, tzOptionLabel } from '@ab/time';
import { t } from '@ab/mobile-kit';
import type { EditForm } from '@/users/edit/edit-form';
import type { TextKey, UserEditFieldsProps } from './UserEditFields.types';

const city = (id: string): string | undefined => (t.tz as Record<string, string | undefined>)[id];

/** The option lists and one text field's binding: error, editable, value and change. */
export function userEditFields({ form, onChange, errors, readOnly }: UserEditFieldsProps) {
  const set = (patch: Partial<EditForm>) => onChange({ ...form, ...patch });
  const text = (key: TextKey) => ({
    error: errors[key],
    editable: !readOnly,
    value: form[key],
    onChangeText: (value: string) => onChange({ ...form, [key]: value }),
  });
  const locales = (['ar', 'en'] as const).map((l) => ({
    value: l,
    label: t.language[l],
    disabled: readOnly,
  }));
  const zones = tzChoices(form.tz).map((id) => ({
    value: id,
    label: tzOptionLabel(id, city(id)),
    disabled: readOnly,
  }));
  return { set, text, locales, zones };
}
