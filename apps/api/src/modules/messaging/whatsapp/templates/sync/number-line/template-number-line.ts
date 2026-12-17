import type { TemplateLineSync, TemplateNumberSyncView } from '@ab/shared';
import { isWaLine, type WaLine } from '@ab/catalog';
import type { OverlayNumber } from '@/common/configuration/integrations/numbers-overlay';
import { lineProvider, loadEnv } from '@/config/env/env';
import {
  CRM_MANAGED, EVOLUTION_NO_TEMPLATES,
} from '@/modules/messaging/whatsapp/templates/catalog/template.mapper';
import type { NumberRef } from '@/modules/messaging/whatsapp/templates/catalog/types';
import type { TemplatesRepo } from '@/modules/messaging/whatsapp/templates/catalog/templates.repo';
import { httpError } from '@/common/http/errors';

// Under legacy a number has no client of its own, so it runs its role's line sync; read-only.

/**
 * A calls-only number (docs/28 §10) has no line and no templates: nothing read, nothing written.
 */
const CALLS_NO_TEMPLATES = 'calls_no_templates';

/**
 * The line syncs from its env driver, so only a number on that driver may answer for it: a
 * disabled one, an Evolution one (no templates) or another driver's would claim a list not its own.
 */
const REFUSALS: readonly (readonly [string, (ref: NumberRef, line: WaLine) => boolean])[] = [
  ['not_configured', (ref) => !ref.enabled],
  [EVOLUTION_NO_TEMPLATES, (ref) => ref.provider === 'evolution'],
  ['not_line_number', (ref, line) => ref.provider !== lineProvider(loadEnv(), line)],
];
const refusal = (ref: NumberRef, line: WaLine): string | undefined =>
  REFUSALS.find(([, refused]) => refused(ref, line))?.[0];

export interface NumberLineDeps {
  queries: Pick<TemplatesRepo, 'numberRef'>;
  /** syncLine() + rememberSync() for one line, as POST /messaging/templates/health runs it. */
  syncLine: (line: WaLine, now: Date) => Promise<TemplateLineSync>;
  /** activeNumberId(): the role's number in module mode; undefined under legacy. */
  activeNumberId: (line: WaLine) => string | undefined;
}

/** The answer before any read: nothing counted, nothing written. */
export const unread = (numberId: string, now: Date) => ({
  number_id: numberId,
  checked_at: now.toISOString(),
  meta_count: 0,
  synced: 0,
  number_ids: [],
});

/** A line's sync as the number card's answer; written = this number when the sync read the list. */
function lineAsNumber(sync: TemplateLineSync, numberId: string): TemplateNumberSyncView {
  const { line, ok, error, message, checked_at, meta_count, synced } = sync;
  const said = {
    ...(error === undefined ? {} : { error }),
    ...(message === undefined ? {} : { message }),
  };
  return {
    number_id: numberId,
    line,
    ok,
    ...said,
    checked_at,
    meta_count,
    synced,
    number_ids: ok ? [numberId] : [],
  };
}

/** Legacy: the number's role names its line (404 unknown_number; a calls number has none). */
export async function syncByLine(
  deps: NumberLineDeps,
  numberId: string,
  now: Date,
): Promise<TemplateNumberSyncView> {
  const ref = await deps.queries.numberRef(numberId);
  if (!ref) throw httpError(404, 'unknown_number');
  const line = isWaLine(ref.purpose) ? ref.purpose : null;
  const error = line ? refusal(ref, line) : CALLS_NO_TEMPLATES;
  if (!line || error) return { ...unread(numberId, now), ok: false, error };
  return lineAsNumber(await deps.syncLine(line, now), numberId);
}

/** Only the role's own crm number reads the CRM list (docs/39); others answer crm_managed. */
export async function syncCrmNumber(
  deps: NumberLineDeps,
  n: OverlayNumber,
  now: Date,
): Promise<TemplateNumberSyncView> {
  const line = isWaLine(n.purpose) && deps.activeNumberId(n.purpose) === n.id ? n.purpose : null;
  if (!line) return { ...unread(n.id, now), ok: false, error: CRM_MANAGED };
  return lineAsNumber(await deps.syncLine(line, now), n.id);
}
