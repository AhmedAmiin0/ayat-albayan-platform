import { isWaLine, type WaLine } from '@ab/catalog';
import { numberByPhoneId, overlayNumbers } from '@/common/configuration/integrations/numbers-overlay';
import {
  isGraphEnv,
  lineEnvs,
  loadEnv,
  type Env,
  type KapsoLineEnv,
  type LineEnvs,
  type WhatsappEnv,
} from '@/config/env/env';
import { kapsoLine } from '@/config/env/whatsapp/env.kapso';

// Which of our numbers run on the Kapso driver, with the Kapso key the senders already use (the
// integration config / Vault through loadEnv() or the numbers overlay; never a new env var). Holds
// the key: never log a result. Module mode reads the numbers overlay; legacy the two lines.

export interface KapsoNumber {
  env: KapsoLineEnv;
  line: WaLine;
  /** The wa_numbers row, module mode only (legacy resolves it from the database). */
  numberId?: string;
}

const isKapso = (env: WhatsappEnv | null): env is KapsoLineEnv => env?.provider === 'kapso';

/** Legacy: each line whose driver is Kapso. */
function legacyLines(lines: LineEnvs): KapsoNumber[] {
  const out: KapsoNumber[] = [];
  for (const line of ['chat', 'notifications'] as const) {
    const env = lines[line];
    if (isKapso(env)) out.push({ env, line });
  }
  return out;
}

/** The Kapso number Meta names by this phone_number_id; null = not ours or not on Kapso (ignored). */
export function kapsoNumberFor(
  phoneNumberId: string,
  read: () => LineEnvs = () => lineEnvs(loadEnv()),
): KapsoNumber | null {
  if (overlayNumbers()) {
    const n = numberByPhoneId(phoneNumberId);
    return n && isKapso(n.env) && isWaLine(n.purpose)
      ? { env: n.env, line: n.purpose, numberId: n.id }
      : null;
  }
  return legacyLines(read()).find((n) => n.env.phoneNumberId === phoneNumberId) ?? null;
}

/** A meta chat number read through Kapso's keys (its own ids); null = Kapso's keys unset. */
function viaKapso(env: WhatsappEnv | null, keys: Env): KapsoLineEnv | null {
  if (isKapso(env)) return env;
  const graph = env !== null && isGraphEnv(env) ? env : null;
  const base = keys.KAPSO_API_BASE?.replace(/\/+$/, '');
  const apiKey = keys.KAPSO_API_KEY;
  if (!graph || !base || !apiKey) return null;
  const { phoneNumberId, wabaId } = graph;
  const version = keys.KAPSO_API_VERSION;
  return { provider: 'kapso', base, version, phoneNumberId, wabaId, apiKey };
}

/**
 * Every enabled chat number Kapso can still read: the catch-up jobs' work list. Kapso stays
 * subscribed while the chat line moves to Meta, so a chat line on meta is covered too as long
 * as KAPSO_API_BASE and KAPSO_API_KEY are set (a message staff send from Kapso's inbox, or a
 * webhook Kapso missed, is still read back).
 */
export function kapsoChatNumbers(): KapsoNumber[] {
  const keys = loadEnv();
  const numbers = overlayNumbers();
  if (!numbers) return legacyChat(kapsoLine(keys, 'chat'));
  return numbers.flatMap((n) => {
    const env = n.enabled && n.purpose === 'chat' ? viaKapso(n.env, keys) : null;
    return env ? [{ env, line: 'chat' as const, numberId: n.id }] : [];
  });
}

const legacyChat = (env: KapsoLineEnv | null): KapsoNumber[] =>
  env ? [{ env, line: 'chat' }] : [];
