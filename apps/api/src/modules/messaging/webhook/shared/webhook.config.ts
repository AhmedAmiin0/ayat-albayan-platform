import { callsNumber } from '@/common/configuration/integrations/calls-number';
import { overlayNumbers, type OverlayNumber } from '@/common/configuration/integrations/numbers-overlay';
import { crmWebhookSecret } from '@/config/env/whatsapp/env.crm';
import { appSecrets, kapsoWebhookSecret, lineNumbers, type Env } from '@/config/env/env';
import type { WebhookConfig } from '@/modules/messaging/webhook/webhook.service';

/** A token so tests can swap the webhook settings. */
export const WEBHOOK_CONFIG = Symbol('WEBHOOK_CONFIG');

/**
 * Webhook settings from env (docs/12 §13.6). The chat number comes from WA_CHAT_PHONE_NUMBER_ID
 * alone (lineNumbers), so a half-configured chat line still receives and stores its messages.
 */
export function webhookConfig(env: Env): WebhookConfig {
  return {
    appSecrets: appSecrets(env),
    verifyToken: env.WA_VERIFY_TOKEN,
    numbers: lineNumbers(env),
    kapsoSecret: kapsoWebhookSecret(env),
    wacrmSecret: crmWebhookSecret(env),
  };
}

/**
 * The signature keys. Legacy (numbers null): appSecrets(env) exactly. Module mode (docs/23c decision 7):
 * the role keys loadEnv() already laid from each default number (blank = unset, never a legacy key) plus
 * every number's own non-blank app secret, distinct.
 */
export function signatureSecrets(env: Env, numbers: readonly OverlayNumber[] | null): string[] {
  const base = appSecrets(env);
  if (numbers === null) return base;
  const own = numbers.map((n) => n.appSecret).filter((s): s is string => typeof s === 'string' && s.trim() !== '');
  return [...new Set([...base, ...own])];
}

/** Each linked app's verify token once; none under legacy (numbers null). */
function appVerifyTokens(numbers: readonly OverlayNumber[] | null): string[] {
  return [...new Set((numbers ?? []).flatMap((n) => (n.verifyToken ? [n.verifyToken] : [])))];
}

/**
 * The provider's value: the same fields, read per access from `read()` (loadEnv: env + the
 * database's integration config), so a secret or number the admin saves applies without a restart.
 * `overlay` is the numbers overlay of module mode (null under legacy), read per access too.
 */
export function liveWebhookConfig(read: () => Env): WebhookConfig {
  return {
    get appSecrets() {
      return signatureSecrets(read(), overlayNumbers());
    },
    get verifyToken() {
      return read().WA_VERIFY_TOKEN;
    },
    get appVerifyTokens() {
      return appVerifyTokens(overlayNumbers());
    },
    get numbers() {
      return lineNumbers(read());
    },
    get kapsoSecret() {
      return kapsoWebhookSecret(read());
    },
    get wacrmSecret() {
      return crmWebhookSecret(read());
    },
    get overlay() {
      return overlayNumbers();
    },
    get calls() {
      const n = callsNumber();
      return n ? { id: n.id, purpose: 'calls' as const, phone_number_id: n.phoneNumberId } : null;
    },
  };
}
