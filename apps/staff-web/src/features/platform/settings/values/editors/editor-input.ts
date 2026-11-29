import { normalizePhone } from '@ab/core';
import type { IntDef, IntListDef, SettingKey } from '@ab/settings';
import {
  flag,
  onKey,
  str,
  type SettingsForm,
} from '@/features/platform/settings/registry-form/settings-form';
import { boundsText } from '@/features/platform/settings/values/lib/value-format';
import { describedBy, type RowIds } from './editor-props';

/** The parts of a count's definition the number box reads. */
type CountDef = Pick<IntDef, 'type' | 'nullable'> | Pick<IntListDef, 'type'>;

interface AriaInput {
  settingKey: SettingKey;
  ids: RowIds;
  error: string | undefined;
  /** An extra line between the bounds and the error (the phone preview). */
  extra?: string | false;
}

/** The editor's described-by list (bounds, extra line, error) and its invalid flag. */
export const editorAria = ({ settingKey, ids, error, extra }: AriaInput) => ({
  'aria-describedby': describedBy(boundsText(settingKey) && ids.bounds, extra, error && ids.error),
  'aria-invalid': error ? true : undefined,
});

/** The E.164 form a typed phone will be saved in, when it differs from what was typed. */
export function phonePreview(value: string, phone: boolean): string | null {
  if (!phone) return null;
  const normal = normalizePhone(value);
  return normal.ok && normal.e164 !== value ? normal.e164 : null;
}

/** An OFF-able count has a switch; the box is on when it has none or the switch is on. */
export function numberSwitch(def: CountDef, form: SettingsForm, field: string) {
  const nullable = def.type === 'int' && def.nullable === true;
  return { nullable, on: !nullable || flag(form, onKey(field)) };
}

/** The typed count that picks the unit's word (singular, dual, plural); none for a list. */
export function typedAmount(def: CountDef, form: SettingsForm, field: string) {
  const typed = str(form, field).trim();
  return def.type === 'int' && typed !== '' ? Number(typed) : undefined;
}
