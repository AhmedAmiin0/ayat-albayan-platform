import type { SettingsUpdate } from '@ab/settings';

/** One value per camelCase field; a nullable number also has `<field>On` (late cancel ON/OFF). */
export type SettingsForm = Record<string, string | boolean>;
export type SettingsErrors = Partial<Record<string, string>>;
export type SettingsResult =
  | { ok: true; value: SettingsUpdate }
  | { ok: false; errors: SettingsErrors };

export interface FieldInput {
  form: SettingsForm;
  field: string;
}
