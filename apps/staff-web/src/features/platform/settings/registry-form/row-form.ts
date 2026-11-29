import {
  SETTING_DEFAULTS,
  SETTING_FIELD_OF,
  settingDef,
  settingsUpdateSchema,
  type AcademySettings,
  type IntDef,
  type SettingDef,
  type SettingKey,
  type SettingsUpdate,
} from '@ab/settings';
import { t } from '@ab/web-kit';
import { fieldValue } from './field-value';
import { onKey, scalarText, shapeFields } from './form-fields';
import { isDirty } from './settings-dirty';
import { formValue } from './settings-form';
import type { SettingsForm } from './settings-form.types';

// One setting at a time (docs/26b §2: each row saves on its own), same ids as settings-form.ts.

type Value = AcademySettings[SettingKey];

const nullableIntFields = (field: string, def: IntDef, value: Value): SettingsForm => ({
  [field]: scalarText(value ?? def.onValue ?? def.min),
  [onKey(field)]: value !== null,
});

/** One setting's stored value → its editor fields. */
export function rowForm(key: SettingKey, value: Value): SettingsForm {
  const def = settingDef(key);
  const field = SETTING_FIELD_OF[key];
  if (def.type === 'json') return shapeFields(field, def, value);
  if (def.type === 'int' && def.nullable) return nullableIntFields(field, def, value);
  return { [field]: value === null ? '' : formValue(def, value) };
}

export const defaultForm = (key: SettingKey): SettingsForm => rowForm(key, SETTING_DEFAULTS[key]);

export const isModified = (key: SettingKey, settings: AcademySettings): boolean =>
  isDirty(key, rowForm(key, settings[key]), defaultForm(key));

/** Fields → the PATCH /settings value (a phone typed locally becomes E.164 when it can). */
export const rowValue = (key: SettingKey, form: SettingsForm): unknown =>
  fieldValue(settingDef(key), { form, field: SETTING_FIELD_OF[key] });

const fill = (s: string, v: { min: number; max: number }): string =>
  s.replace('{min}', String(v.min)).replace('{max}', String(v.max));

/** The one line under the editor for a refused value. */
export function rowError(def: SettingDef, message: string): string {
  const v = t.settingsValues;
  if (message === 'not_ascending') return t.settings.notAscending;
  if (def.type === 'int' || def.type === 'int_list') return fill(v.invalidRange, def);
  if (def.type === 'string')
    return fill(v.invalidLength, { min: def.minLength, max: def.maxLength });
  if (def.type === 'e164') return t.settings.invalidPhone;
  return t.settings.invalidText;
}

export type RowResult =
  | { ok: true; body: SettingsUpdate; value: unknown }
  | { ok: false; error: string };

/** Validates one setting with the API's own schema; the body holds only that setting. */
export function rowUpdate(key: SettingKey, form: SettingsForm): RowResult {
  const field = SETTING_FIELD_OF[key];
  const value = rowValue(key, form);
  const parsed = settingsUpdateSchema.safeParse({ [field]: value });
  if (parsed.success && Object.hasOwn(parsed.data, field))
    return { ok: true, body: parsed.data, value };
  const message = parsed.success ? '' : (parsed.error.issues[0]?.message ?? '');
  return { ok: false, error: rowError(settingDef(key), message) };
}
