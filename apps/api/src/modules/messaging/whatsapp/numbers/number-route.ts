import {
  NOTIFICATION_CATALOGUE,
  routeSession,
  routeTemplate,
  type RoutableNumber,
} from '@ab/shared';
import { isWaLine, type WaLine } from '@ab/catalog';
import type { OverlayNumber } from '@/common/configuration/integrations/numbers-overlay';
import type { DueMessage } from '@/modules/messaging/whatsapp/sender/sender.due';
import { movedReopen } from '@/modules/messaging/whatsapp/sender/send-line';
import type { TemplateRow } from '@/modules/messaging/whatsapp/whatsapp.types';

// Module mode's per-row number pick (docs/23 phase 5, contract docs/23c decisions 3–5). Pure: the
// sender loads a RoutePass once per pass and asks routeOf() for every due row. Legacy never gets here.

/** The number a row leaves from, and its role (stamped as messages.line at claim, decision 8). */
export interface NumberRoute {
  numberId: string;
  line: WaLine;
}

/** template key → number id → message_template_numbers.status. */
export type Approvals = ReadonlyMap<string, ReadonlyMap<string, string>>;

/** What one pass routes with. */
export interface RoutePass {
  numbers: readonly RoutableNumber[];
  /** template key → its catalogue row's notification_rules.number_id (absent / null = none chosen). */
  ruleNumbers: ReadonlyMap<string, string | null>;
  approvals: Approvals;
  /** The crm numbers (docs/19): their approval is message_templates.status (set by hand), never a per-number row. */
  crm?: ReadonlySet<string>;
  /** The keys a crm number may send (gateApprovedKeys); absent = message_templates.status. */
  crmApproved?: ReadonlySet<string>;
}

/**
 * The numbers routing may ever pick: never a `calls` number (docs/28 §10: it never sends a
 * message).
 */
export function messagingNumbers(
  numbers: readonly OverlayNumber[],
): (OverlayNumber & { purpose: WaLine })[] {
  return numbers.filter((n): n is OverlayNumber & { purpose: WaLine } => isWaLine(n.purpose));
}

/** An overlay number as routing sees it: sendable = enabled with a working config of its own. */
export function routable(n: OverlayNumber & { purpose: WaLine }): RoutableNumber {
  const { id, purpose, enabled, is_default, fallback_rank, created_at } = n;
  return {
    id,
    purpose,
    enabled,
    is_default,
    fallback_rank,
    created_at,
    sendable: enabled && n.env !== null,
  };
}

/**
 * Template key → the number of the FIRST non-manual catalogue entry whose templates list it (its
 * stored notification_rules row's number_id; null when the row or its number is unset).
 */
export function ruleNumbers(
  numberOf: (entryKey: string) => string | null,
): Map<string, string | null> {
  const out = new Map<string, string | null>();
  for (const entry of NOTIFICATION_CATALOGUE) {
    if (entry.manual) continue;
    for (const key of entry.templates) if (!out.has(key)) out.set(key, numberOf(entry.key));
  }
  return out;
}

/** Some number holds this key approved (message_template_numbers). */
const onSomeNumber = (approvals: Approvals, key: string): boolean =>
  [...(approvals.get(key)?.values() ?? [])].includes('approved');

/**
 * A row RouteRepo.templates read that some number may send: approved on the registry or on a
 * number, or by the crm gate (crmApproved). A CRM_GATED_KEYS row with none of these is dropped,
 * so due() never reads its messages.
 */
export function sendableSomewhere(
  pass: Pick<RoutePass, 'approvals' | 'crmApproved'>,
  template: Pick<TemplateRow, 'key' | 'status'>,
): boolean {
  const byCrm = pass.crmApproved?.has(template.key) === true;
  return template.status === 'approved' || byCrm || onSomeNumber(pass.approvals, template.key);
}

/** A crm number's approval: the crm gate's keys, else the hand-set message_templates.status. */
const crmApproved = (pass: RoutePass, template: Pick<TemplateRow, 'key' | 'status'>): boolean =>
  pass.crmApproved?.has(template.key) ?? template.status === 'approved';

/**
 * Decision 4: approved on a number = its message_template_numbers row says approved; with no row yet,
 * the role's default number counts as approved when message_templates.status is approved. A crm number
 * reads message_templates.status only: a row left from its meta days must not override the hand-set status.
 */
export function approvedOn(pass: RoutePass, template: Pick<TemplateRow, 'key' | 'line' | 'status'>): (id: string) => boolean {
  const rows = pass.approvals.get(template.key);
  const fallback = pass.numbers.find((n) => n.purpose === template.line && n.is_default)?.id;
  return (id) => {
    if (pass.crm?.has(id)) return crmApproved(pass, template);
    const status = rows?.get(id);
    if (status !== undefined) return status === 'approved';
    return id === fallback && template.status === 'approved';
  };
}

/** A session text, or a reopen moved to a notifications number: its stamp, never a fallback. */
const stampedNumber = (pass: RoutePass, row: DueMessage): string | null =>
  routeSession(pass.numbers, { numberId: row.number_id, line: row.line ?? 'notifications' });

function templateNumber(pass: RoutePass, template: TemplateRow | null): string | null {
  if (!template) return null;
  return routeTemplate({
    numbers: pass.numbers,
    ruleNumberId: pass.ruleNumbers.get(template.key) ?? null,
    templateNumberId: template.number_id,
    line: template.line,
    approvedOn: approvedOn(pass, template),
  });
}

/** A campaign row is counted on its stamp (docs/77-crm-campaigns-plan rule 7): it never moves. */
function campaignNumber(pass: RoutePass, at: { row: DueMessage; template: TemplateRow | null }) {
  const n = pass.numbers.find((x) => x.id === at.row.number_id && x.purpose === 'chat');
  const id = n ? routeSession(pass.numbers, { numberId: n.id, line: 'chat' }) : null;
  return id !== null && at.template && approvedOn(pass, at.template)(id) ? id : null;
}

const pick = (pass: RoutePass, at: { row: DueMessage; template: TemplateRow | null }) => {
  if (at.row.origin_kind === 'broadcast') return campaignNumber(pass, at);
  const stamped = !at.row.template_key || movedReopen(at.row);
  return stamped ? stampedNumber(pass, at.row) : templateNumber(pass, at.template);
};

/** The row's number now; null = none can send it (it stays queued, untouched). Sessions never fall back. */
export function routeOf(
  pass: RoutePass,
  at: { row: DueMessage; template: TemplateRow | null },
): NumberRoute | null {
  const id = pick(pass, at);
  const n = id === null ? undefined : pass.numbers.find((x) => x.id === id);
  return n ? { numberId: n.id, line: n.purpose } : null;
}
