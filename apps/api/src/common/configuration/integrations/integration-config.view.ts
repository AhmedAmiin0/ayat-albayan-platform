import { INTEGRATION_KEYS, type IntegrationConfigItem } from '@ab/catalog';
import { integrationKeyAvailable } from '@/config/env/env.stripe';
import type { PlainRow, SecretStatus } from './integration-config.repo';

interface ViewInput {
  plain: readonly PlainRow[];
  secrets: readonly SecretStatus[];
  /** The server env (raw strings), the fallback. */
  env: NodeJS.ProcessEnv;
}

type Def = (typeof INTEGRATION_KEYS)[number];

interface Found {
  row: { updated_at: string } | undefined;
  value: string | null;
  fromEnv: string | null;
}

const nonBlank = (v: string | undefined): string | null =>
  v !== undefined && v.trim() !== '' ? v.trim() : null;

/**
 * GET /settings/integrations: every registry key with where its value comes from. A secret is only
 * ever `set` / `source`: its value (from Vault OR env) is never put in the view. The Stripe group
 * is listed only where the module exists (FEATURE_STRIPE test or live, docs/30), nowhere else.
 */
export function integrationItems(input: ViewInput): IntegrationConfigItem[] {
  return INTEGRATION_KEYS.filter((d) => integrationKeyAvailable(d.key, input.env)).map((d) =>
    itemOf(d, found(d, input)),
  );
}

function found(d: Def, input: ViewInput): Found {
  const fromEnv = nonBlank(input.env[d.key]);
  if (d.secret) return { row: input.secrets.find((s) => s.key === d.key), value: null, fromEnv };
  const row = input.plain.find((p) => p.key === d.key && nonBlank(p.value) !== null);
  return { row, value: row ? nonBlank(row.value) : fromEnv, fromEnv };
}

function itemOf({ key, group, secret }: Def, f: Found): IntegrationConfigItem {
  const envSource = f.fromEnv === null ? 'unset' : 'env';
  const source = f.row ? 'db' : envSource;
  const updated_at = f.row ? f.row.updated_at : null;
  return { key, group, secret, value: f.value, set: source !== 'unset', source, updated_at };
}
