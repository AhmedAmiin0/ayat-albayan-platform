import {
  INTEGRATION_KEYS,
  integrationValueValid,
  isIntegrationPlainKey,
  type IntegrationKey,
} from '@ab/catalog';

// The one-off import: copies the server env's CURRENT integration values into
// the database (plain → integration_config, secret → Vault). Pure here, so it is tested without a
// database; config-import-env.ts wires it to the service-role client.

export interface ImportStore {
  /** Keys that already have a DB value (plain row or Vault secret). */
  existing(): Promise<ReadonlySet<string>>;
  setPlain(key: IntegrationKey, value: string): Promise<void>;
  setSecret(key: IntegrationKey, value: string): Promise<void>;
}

export type ImportOutcome = 'imported' | 'skipped (not set in env)' | 'skipped (already in the database)' | 'skipped (invalid value)';

interface Candidate {
  key: IntegrationKey;
  value: string;
  stored: boolean;
  overwrite: boolean;
}

const invalidPlain = (c: Candidate): boolean =>
  isIntegrationPlainKey(c.key) && !integrationValueValid(c.key, c.value);

/** The first matching reason wins, in this order. */
const SKIPS: readonly { outcome: ImportOutcome; applies: (c: Candidate) => boolean }[] = [
  { outcome: 'skipped (not set in env)', applies: (c) => c.value === '' },
  { outcome: 'skipped (already in the database)', applies: (c) => c.stored && !c.overwrite },
  { outcome: 'skipped (invalid value)', applies: invalidPlain },
];

/** One line per key, KEY NAMES ONLY: nothing returned here ever holds a value. */
export async function importEnv(input: {
  env: NodeJS.ProcessEnv;
  store: ImportStore;
  overwrite: boolean;
}): Promise<string[]> {
  const { env, store, overwrite } = input;
  const existing = await store.existing();
  const lines: string[] = [];
  for (const { key, secret } of INTEGRATION_KEYS) {
    const value = env[key]?.trim() ?? '';
    const candidate = { key, value, stored: existing.has(key), overwrite };
    const skip = SKIPS.find((s) => s.applies(candidate));
    if (skip) {
      lines.push(`${key}: ${skip.outcome}`);
      continue;
    }
    await (secret ? store.setSecret(key, value) : store.setPlain(key, value));
    lines.push(`${key}: imported`);
  }
  return lines;
}
