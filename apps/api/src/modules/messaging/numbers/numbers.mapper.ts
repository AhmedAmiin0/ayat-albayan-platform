import {
  evolutionConfigOf,
  evolutionStateOf,
  evolutionSyncOf,
  type LineCheckView,
  type NumberEvolutionView,
  type NumberHealth,
  numberViewSchema,
  type NumberView,
} from '@ab/shared';
import { z } from 'zod';
import { EVOLUTION_MODES, WA_PROVIDERS, type WaProvider } from '@ab/catalog';
import type { Json } from '@ab/db';
import { asResponse } from '@/common/http/returns';
import { evolutionHookOf } from '@/config/env/whatsapp/env.evolution';
import { displayE164 } from '@/modules/messaging/whatsapp/lines/line-health.store';
import type { NumberRow } from './numbers.repo';
import type { SecretStatus } from './config/numbers.secrets';

const providerOf = (p: string): WaProvider => WA_PROVIDERS.find((k) => k === p) ?? 'meta';

/** An Evolution number's engine, switch and last state (docs/19); null on any other provider. */
function evolutionOf(row: NumberRow): NumberEvolutionView | null {
  const mode = EVOLUTION_MODES.find((m) => m === row.evolution_mode);
  if (row.provider !== 'evolution' || !mode) return null;
  const state = evolutionStateOf(row.evolution_state);
  const config = evolutionConfigOf(row.evolution_config);
  return {
    mode,
    auto_sends: row.evolution_auto_sends,
    state,
    state_at: row.evolution_state_at,
    config,
    sync: evolutionSyncOf(row.evolution_sync),
    hook_url: evolutionHookOf(config, row.phone_number_id),
  };
}

const lenientText = z.string().nullable().catch(null);
const textItem = z.union([z.string(), z.unknown().transform(() => null)]);

/** The stored health jsonb: an unknown field reads as its empty value, never a failure. */
const storedHealthSchema = z.object({
  ok: z.boolean().catch(false),
  status: lenientText,
  quality_rating: lenientText,
  verified_name: lenientText,
  gaps: z
    .array(textItem)
    .catch([])
    .transform((gaps) => gaps.filter((g) => g !== null)),
  errors: z.number().catch(0),
});

/** The stored health jsonb → its view (unknown shapes read as null fields). */
export function healthOf(raw: Json | null): NumberHealth | null {
  const parsed = storedHealthSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

export function numberView(row: NumberRow, status: SecretStatus): NumberView {
  const s = status.get(row.id) ?? {};
  const state = (at: string | undefined) => ({ set: at !== undefined, updated_at: at ?? null });
  return asResponse(numberViewSchema, {
    id: row.id,
    label: row.label,
    purpose: row.purpose,
    provider: providerOf(row.provider),
    phone_number_id: row.phone_number_id,
    waba_id: row.waba_id,
    app_id: row.app_id,
    display_phone_e164: row.display_phone_e164,
    enabled: row.enabled,
    is_default: row.is_default,
    fallback_rank: row.fallback_rank,
    health: healthOf(row.health),
    checked_at: row.checked_at,
    updated_at: row.updated_at,
    secrets: {
      access_token: state(s.access_token),
      app_secret: state(s.app_secret),
      evolution_token: state(s.evolution_token),
      evolution_cloud_token: state(s.evolution_cloud_token),
      evolution_proxy_password: state(s.evolution_proxy_password),
    },
    evolution: evolutionOf(row),
  });
}

/** The health view as the jsonb column stores it. */
export function healthJson(h: NumberHealth): Json {
  return {
    ok: h.ok,
    status: h.status,
    quality_rating: h.quality_rating,
    verified_name: h.verified_name,
    gaps: [...h.gaps],
    errors: h.errors,
  };
}

/**
 * A crm line has no phone call to answer: its GET /me did (no error) and the key may send.
 * Every other driver: the phone call answered with a display number.
 */
const ANSWERED: Partial<Record<WaProvider, (v: LineCheckView) => boolean>> = {
  crm: (v) => v.errors.length === 0 && v.crm_send_scope !== false,
};

/** One line check → what its phone id's rows keep (no token; the number only on an answer). */
export function healthFromCheck(v: LineCheckView): {
  health: NumberHealth;
  checked_at: string;
  display_phone_e164?: string;
} {
  const e164 = displayE164(v.display_phone_number);
  const health: NumberHealth = {
    ok: (ANSWERED[v.provider] ?? (() => e164 !== null))(v),
    status: v.status,
    quality_rating: v.quality_rating,
    verified_name: v.verified_name?.slice(0, 200) ?? null,
    gaps: v.gaps,
    errors: v.errors.length,
  };
  return { health, checked_at: v.checked_at, ...(e164 ? { display_phone_e164: e164 } : {}) };
}
