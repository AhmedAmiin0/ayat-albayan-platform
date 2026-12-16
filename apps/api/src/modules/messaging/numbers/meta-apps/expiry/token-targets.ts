import { ar } from '@/common/infra/i18n/server-text';
import type {
  MetaAppRow,
  MetaAppSecrets,
  NumberLink,
} from '@/modules/messaging/numbers/meta-apps/store';
import type { TokenTarget } from './expiry.types';

interface Stored {
  apps: readonly MetaAppRow[];
  appSecrets: ReadonlyMap<string, MetaAppSecrets>;
  numbers: readonly NumberLink[];
  /** Each number's OWN token (a linked number without one uses its app's, checked as the app). */
  numberTokens: ReadonlyMap<string, string>;
  /** WA_ACCESS_TOKEN of the integration config and WA_API_VERSION. */
  integration: { token?: string; version: string };
}

type Candidate = Omit<TokenTarget, 'token'> & { token: string | undefined };

const kept = (c: Candidate): TokenTarget[] => (c.token ? [{ ...c, token: c.token }] : []);

/** Every token the platform stores, each once at the Graph version it is used with. */
export function tokenTargets(s: Stored): TokenTarget[] {
  const versions = new Map(s.apps.map((a) => [a.id, a.api_version]));
  const apps = s.apps.map((a) => ({
    target: `app:${a.id}`,
    kind: 'app' as const,
    name: a.label,
    version: a.api_version,
    token: s.appSecrets.get(a.id)?.access_token,
  }));
  const numbers = s.numbers.map((n) => ({
    target: `number:${n.id}`,
    kind: 'number' as const,
    name: n.label,
    version: versions.get(n.meta_app_id ?? '') ?? s.integration.version,
    token: s.numberTokens.get(n.id),
  }));
  const integration = {
    target: 'integration:WA_ACCESS_TOKEN',
    kind: 'integration' as const,
    name: ar.metaApps.alerts.integrationName,
    version: s.integration.version,
    token: s.integration.token,
  };
  return [...apps, ...numbers, integration].flatMap(kept);
}
