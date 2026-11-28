import { normalizePhone } from '@ab/core';
import { byType, type JsonDef, type SettingDef, type SettingTypeTable } from '@ab/settings';
import { flag, onKey, shapeId, str } from './form-fields';
import type { FieldInput } from './settings-form.types';

/** A blank box is not 0: it fails validation like any other bad number. */
const num = (v: string): number => (v.trim() === '' ? Number.NaN : Number(v.trim()));
/** Accepts comma, Arabic comma or space separated numbers. */
const list = (v: string): number[] =>
  v
    .split(/[\s,،]+/)
    .filter(Boolean)
    .map(Number);
/** Any typed phone → E.164 when it can be read; otherwise sent as typed and refused. */
const phone = (v: string): string => {
  const r = normalizePhone(v);
  return r.ok ? r.e164 : v;
};

/** A json setting's object: filled boxes only; null when it may be unset and none is filled. */
function shapeValue(def: JsonDef, input: FieldInput): Record<string, string> | null {
  const out: Record<string, string> = {};
  for (const f of def.shape) {
    const v = str(input.form, shapeId(input.field, f.name)).trim();
    if (v !== '') out[f.name] = v;
  }
  return def.nullable && Object.keys(out).length === 0 ? null : out;
}

const text = (input: FieldInput): string => str(input.form, input.field);

const FIELD_VALUE: SettingTypeTable<(input: FieldInput) => unknown> = {
  json: (def) => (input) => shapeValue(def, input),
  bool: () => (input) => input.form[input.field] === true,
  int: (def) => (input) =>
    def.nullable && !flag(input.form, onKey(input.field)) ? null : num(text(input)),
  int_list: () => (input) => list(text(input)),
  e164: () => (input) => phone(text(input)),
  tz: () => text,
  currency: () => text,
  string: () => text,
  enum: () => text,
};

/** One field's PATCH value, as the API's schema reads it. */
export const fieldValue = (def: SettingDef, input: FieldInput): unknown =>
  byType(FIELD_VALUE, def)(input);
