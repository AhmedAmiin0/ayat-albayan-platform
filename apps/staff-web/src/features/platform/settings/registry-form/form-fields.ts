import type { JsonDef } from '@ab/settings';
import { z } from 'zod';
import type { SettingsForm } from './settings-form.types';

export const onKey = (field: string): string => `${field}On`;
export const str = (form: SettingsForm, key: string): string => {
  const v = form[key];
  return typeof v === 'string' ? v : '';
};
export const flag = (form: SettingsForm, key: string): boolean => form[key] === true;

const scalarSchema = z.union([z.string(), z.number(), z.boolean()]);
const shapeSchema = z.record(z.string(), z.string());
/** A scalar setting's text; null and the json objects (edited through their shape) have none. */
export const scalarText = (v: unknown): string => {
  const r = scalarSchema.safeParse(v);
  return r.success ? String(r.data) : '';
};

/** The id of one field of a json setting's object (`academyContact.site`). */
export const shapeId = (field: string, name: string): string => `${field}.${name}`;

export function shapeFields(field: string, def: JsonDef, v: unknown): SettingsForm {
  const obj = shapeSchema.safeParse(v).data ?? {};
  return Object.fromEntries(def.shape.map((f) => [shapeId(field, f.name), obj[f.name] ?? '']));
}
