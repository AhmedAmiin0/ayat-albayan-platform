import {
  needsTypedConfirm,
  settingZod,
  typedConfirmMatches,
  type SeedEntry,
  type SettingDef,
} from '@ab/settings';
import { confirmationRequired, invalidValue } from './config-entries.errors';

interface Confirm {
  seed: SeedEntry;
  value: unknown;
  prev: unknown;
  confirmText: string | undefined;
}

/** The patched value parsed by the key's setting schema; 422 invalid otherwise. */
export function parsedValue(def: SettingDef, raw: unknown): unknown {
  const parsed = settingZod(def).safeParse(raw);
  if (parsed.success) return parsed.data;
  const issues = parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
  throw invalidValue(issues);
}

/** 428 when the change needs a typed confirmation and the typed text does not match. */
export function assertConfirmed(c: Confirm): void {
  const needed = needsTypedConfirm(c.seed.confirm, c.value, c.prev);
  if (needed && !typedConfirmMatches(c.value, c.confirmText)) throw confirmationRequired();
}
