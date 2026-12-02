import { ACCOUNT_CODE_TEMPLATE } from '@ab/shared';
import { Inject, Injectable, Optional } from '@nestjs/common';
import { overlayNumbers } from '@/common/configuration/integrations/numbers-overlay';
import { lineProvider, loadEnv } from '@/config/env/env';
import { SendGate } from '@/modules/messaging/whatsapp/gate/send-gate';
import { routeOf } from '@/modules/messaging/whatsapp/numbers/number-route';
import { NumberRoutes } from '@/modules/messaging/whatsapp/numbers/number-routes';
import {
  MessageDispatch,
  type SendVia,
} from '@/modules/messaging/whatsapp/sender/message.dispatch';
import type { DueMessage } from '@/modules/messaging/whatsapp/sender/sender.due';
import { SenderRepo } from '@/modules/messaging/whatsapp/sender/sender.repo';
import { errorCode } from '@/modules/messaging/whatsapp/sender/send-plan';
import { WaError, type TemplateRow } from '@/modules/messaging/whatsapp/whatsapp.types';

/** The line every sign-in / password code leaves from (docs/30 §4). */
const CODE_LINE = 'notifications' as const;

interface CodeRowInput {
  phone: string;
  code: string;
  template: Pick<TemplateRow, 'key'>;
}

/**
 * unavailable: the gate is closed, the template is not approved or no line / number can send it.
 * failed: the provider refused.
 */
type CodeSendResult =
  | { status: 'sent' }
  | { status: 'unavailable' }
  | { status: 'failed'; error: string };

/**
 * The sign-in / password code (docs/30 §4): ONE authentication-template send, now, through the
 * same MessageDispatch the outbox uses (driver per line; module mode routes it to a number).
 * Never queued: a `messages` row would keep the code in template_params, readable by staff in
 * the chat. Respects the send gate and WA_ALLOWED_RECIPIENTS (dispatch.ready). Never retried:
 * the user asks again.
 */
/**
 * An Evolution Baileys number is unofficial; a code must come from the academy's official number.
 * The CRM may send codes (docs/30 §4): its inbox users see them.
 */
const NO_CODES: ReadonlySet<string | undefined> = new Set(['evolution']);

/** login_codes.send_error: the outbox's code (Meta, CRM or HTTP status), never the payload. */
const failure = (e: unknown): string =>
  e instanceof WaError ? `wa_${errorCode(e)}`.slice(0, 100) : 'send_failed';

const legacyLine = (): SendVia | null =>
  NO_CODES.has(lineProvider(loadEnv(), CODE_LINE)) ? null : CODE_LINE;

@Injectable()
export class CodeSend {
  constructor(
    private readonly gate: SendGate,
    private readonly queries: SenderRepo,
    private readonly dispatch: MessageDispatch,
    /** Absent = module mode sends nothing. */
    @Optional() @Inject(NumberRoutes) private readonly routes?: NumberRoutes,
  ) {}

  /** Can a code go out now? The template approved, the gate open and a line that can send it. */
  async available(): Promise<boolean> {
    const template = await this.template();
    if (!template || !(await this.gate.open())) return false;
    return (await this.via(codeRow({ phone: '', code: '', template }), template)) !== null;
  }

  async send(input: { phone: string; code: string }): Promise<CodeSendResult> {
    const template = await this.template();
    if (!template || !(await this.gate.open())) return { status: 'unavailable' };
    const row = codeRow({ ...input, template });
    const via = await this.via(row, template);
    if (!via || !this.dispatch.ready(row, via)) return { status: 'unavailable' };
    try {
      await this.dispatch.send(row, template, via);
      return { status: 'sent' };
    } catch (e) {
      return { status: 'failed', error: failure(e) };
    }
  }

  private async template(): Promise<TemplateRow | null> {
    const templates = await this.queries.approvedTemplates();
    return templates.find((t) => t.key === ACCOUNT_CODE_TEMPLATE) ?? null;
  }

  /**
   * The NOTIFICATIONS line only, never a fallback to chat: no notifications line (or number)
   * that can send = unavailable. Legacy: that line's own client (dispatch.ready checks it).
   * Module mode: routing over the enabled notifications numbers only.
   */
  private async via(row: DueMessage, template: TemplateRow): Promise<SendVia | null> {
    const numbers = overlayNumbers();
    if (numbers === null) return legacyLine();
    if (!this.routes) return null;
    const lines = numbers.filter((n) => n.purpose === CODE_LINE && !NO_CODES.has(n.env?.provider));
    const { pass } = await this.routes.pass(lines);
    const codeTemplate = { ...template, line: CODE_LINE, number_id: null };
    const route = routeOf(pass, { row, template: codeTemplate });
    return route?.line === CODE_LINE ? route : null;
  }
}

/** An in-memory row for the dispatch: the code fills {{1}} and the copy-code button. */
export function codeRow(input: CodeRowInput): DueMessage {
  return {
    id: 'account-code',
    phone_e164: input.phone,
    lead_id: null,
    lesson_id: null,
    template_key: input.template.key,
    template_params: { '1': input.code, button: input.code },
    body: null,
    reply_to_wa_id: null,
    dedup_key: null,
    created_by: null,
    attempts: 0,
    expires_at: null,
    error_code: null,
    line: null,
    number_id: null,
    lesson: null,
    guardian: null,
    lead: null,
  };
}
