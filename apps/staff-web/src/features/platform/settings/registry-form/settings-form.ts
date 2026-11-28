import {
  byType,
  SETTING_FIELD_OF,
  SETTINGS_LAYOUT,
  settingDef,
  settingsUpdateSchema,
  type AcademySettings,
  type SettingDef,
  type SettingField,
  type SettingKey,
  type SettingTypeTable,
} from '@ab/settings';
import { t } from '@ab/web-kit';
import type { core } from 'zod';
import { fieldValue } from './field-value';
import { onKey, scalarText, shapeFields } from './form-fields';
import type { SettingsErrors, SettingsForm, SettingsResult } from './settings-form.types';

export { flag, onKey, shapeId, str } from './form-fields';
export type { SettingsErrors, SettingsForm, SettingsResult } from './settings-form.types';

// /admin/settings form ↔ PATCH /settings, generated from the settings registry. Numbers are typed
// counts (hours, weeks, minutes), never times of day (rule 6). The switches with a confirmation
// (registry `form: false`) save on their own and are not part of this form.

/** The keys the generic form edits, in page order (SETTINGS_LAYOUT, section by section). */
export const FORM_KEYS: SettingKey[] = Object.values(SETTINGS_LAYOUT)
  .flat()
  .filter((k) => settingDef(k).form !== false);

export function formValue(def: SettingDef, v: AcademySettings[SettingKey]): string | boolean {
  if (typeof v === 'boolean') return v;
  if (Array.isArray(v)) return v.join(t.common.listSeparator);
  if (v === null) return String(def.type === 'int' ? (def.onValue ?? def.min) : '');
  return scalarText(v);
}

export function settingsForm(s: AcademySettings): SettingsForm {
  const form: SettingsForm = {};
  for (const key of FORM_KEYS) {
    const def = settingDef(key);
    const field = SETTING_FIELD_OF[key];
    if (def.type === 'json') {
      Object.assign(form, shapeFields(field, def, s[key]));
      continue;
    }
    form[field] = formValue(def, s[key]);
    if (def.type === 'int' && def.nullable) form[onKey(field)] = s[key] !== null;
  }
  return form;
}

const ERROR_TEXT: SettingTypeTable<string> = {
  e164: () => t.settings.invalidPhone,
  string: () => t.settings.invalidText,
  tz: () => t.settings.invalidText,
  enum: () => t.settings.invalidText,
  json: () => t.settings.invalidText,
  int: () => t.settings.invalid,
  int_list: () => t.settings.invalid,
  bool: () => t.settings.invalid,
  currency: () => t.settings.invalid,
};

function errorText(def: SettingDef, message: string): string {
  if (message === 'not_ascending') return t.settings.notAscending;
  return byType(ERROR_TEXT, def);
}

function issueErrors(issues: core.$ZodIssue[]): SettingsErrors {
  const errors: SettingsErrors = {};
  for (const issue of issues) {
    const field = String(issue.path[0]) as SettingField;
    const key = FORM_KEYS.find((k) => SETTING_FIELD_OF[k] === field);
    if (key) errors[field] ??= errorText(settingDef(key), issue.message);
  }
  return errors;
}

/**
 * The form as one PATCH, validated with the API's own (registry-generated) schema: every form key,
 * or only `keys` (a page sends just what it changed, so it never rewrites another page's values).
 */
export function settingsUpdate(
  form: SettingsForm,
  keys: readonly SettingKey[] = FORM_KEYS,
): SettingsResult {
  const body: Record<string, unknown> = {};
  for (const key of keys) {
    const field = SETTING_FIELD_OF[key];
    body[field] = fieldValue(settingDef(key), { form, field });
  }
  const parsed = settingsUpdateSchema.safeParse(body);
  if (parsed.success) return { ok: true, value: parsed.data };
  return { ok: false, errors: issueErrors(parsed.error.issues) };
}
