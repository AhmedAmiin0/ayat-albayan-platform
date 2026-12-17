import { z } from 'zod';
import { ar } from '@/common/infra/i18n/server-text';
import { tokenKindSchema } from './expiry.schemas';
import type { ExpiryDays, TokenTarget } from './expiry.types';

const DAY_CHARS = 10;
/** Decoded when a notice is built, so an admin's override of these texts is read (server-text). */
const RENEW_AT = z.record(tokenKindSchema, z.string()).readonly();

/**
 * The admins' bell notice (google_sync_alert, bell only, like the backup alerts). The subject is
 * the push dedup key: one notice per token, step and expiry day, so a daily run repeats nothing
 * and a renewed token that nears its new expiry is warned again.
 */
export function expiryNotice(t: TokenTarget, at: { days: ExpiryDays; expiresAt: string }) {
  const alerts = ar.metaApps.alerts;
  const where = RENEW_AT.decode(alerts.renewAt)[t.kind];
  const reason = alerts.expiry
    .replace('{name}', () => t.name)
    .replace('{days}', () => alerts.days[at.days])
    .replace('{where}', () => where);
  const day = at.expiresAt.slice(0, DAY_CHARS);
  return {
    subject: `meta_token_expiry:${t.target}:${day}:${at.days}`,
    title: alerts.expiryTitle,
    vars: { reason },
    bellOnly: true,
  };
}
