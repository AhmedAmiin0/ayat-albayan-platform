import type { MetaTokenInfo } from '@ab/shared';
import type { DebugToken } from './meta-graph.schemas';

const SECOND_MS = 1_000;

/** Graph's answer as the check shows it: expires_at in seconds, 0 or absent = never (null). */
export function tokenInfo({ data }: DebugToken): MetaTokenInfo {
  const at = data.expires_at ?? 0;
  return {
    valid: data.is_valid,
    type: data.type ?? null,
    expires_at: at > 0 ? new Date(at * SECOND_MS).toISOString() : null,
    scopes: data.scopes ?? [],
  };
}
