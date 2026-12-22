import { WA_ERROR } from '@ab/catalog';
import { z } from 'zod';
import { recipientAllowed, type CrmLineEnv } from '@/config/env/env';
import { crmMediaBody, crmTemplateBody, crmTextBody, type CrmBody } from './crm-body';
import { crmJson, type CrmConn } from './crm-http';
import { crmReportBodies } from './crm-report';
import { crmSubmit, crmTemplates } from './crm-templates';
import { sendReport } from '@/modules/messaging/whatsapp/drivers/waba/waba-report';
import type { FetchLike } from '@/modules/messaging/whatsapp/drivers/meta/graph';
import {
  WaError, type MediaSend, type MetaTemplate, type TemplateRow, type TemplateSend, type WaSent,
  type WhatsappClient,
} from '@/modules/messaging/whatsapp/whatsapp.types';

// The crm driver (docs/19 «crm driver»): a line that sends through the academy CRM's POST
// /messages. The CRM owns the number and its conversations; its templates are listed and
// submitted through the CRM's /templates (docs/39). Samples, inbound media and editing a rejected template stay in the CRM.

interface CrmClientOpts {
  fetch?: FetchLike;
  timeoutMs?: number;
  allowed?: readonly string[] | null;
}

/** Every CRM call but the send. */
const CALL_TIMEOUT_MS = 15_000;
/**
 * POST /messages: the CRM completes a send after the request was aborted (stalls near 35 s), so
 * a shorter deadline turns a sent message into a false `uncertain` failure. A report_ready's two
 * POSTs (90 s) plus signing its PDF link stay under the sender's CLAIM_LEASE_MS (2 min).
 */
const SEND_TIMEOUT_MS = 45_000;

/** The runtime fetch for CRM calls: this file's one global use (H-1). */
export const crmFetch: FetchLike = fetch;

const connOf = (env: CrmLineEnv, opts: CrmClientOpts): CrmConn =>
  ({ env, fetch: opts.fetch ?? crmFetch, timeoutMs: opts.timeoutMs ?? CALL_TIMEOUT_MS });

/** POST /messages answers 201 {data:{message_id, whatsapp_message_id, …}}; only the wamid is kept. */
const sentSchema = z.object({ whatsapp_message_id: z.string().min(1) });

/** What callers recognise as «not supported by the crm driver» (template-env, inbound media, number sync). */
export const crmUnsupported = (what: string): WaError =>
  new WaError(`${what} is not supported by the crm driver (templates and media live in the CRM)`, { code: null, status: 0, unsupported: 'crm' });

const notFound = (e: unknown): boolean => e instanceof WaError && e.info.status === 404;
/** A CRM without /templates (404: overlay not deployed) answers as before: crmUnsupported. */
const older = (what: string) => (e: unknown): never => {
  throw notFound(e) ? crmUnsupported(what) : e;
};

/** A refused template send keeps the name the CRM was asked for (a fallback is not the key's). */
const sentAs = (e: unknown, body: CrmBody): unknown => {
  if (!(e instanceof WaError) || body.type !== 'template') return e;
  return new WaError(e.message, { ...e.info, template: body.template.name });
};

/**
 * WhatsappClient over the CRM's REST API. Without the env every call throws WaError(code null, status 0)
 * before any request, like HttpWhatsappClient. The allow-list is checked before any request.
 */
export class CrmWhatsappClient implements WhatsappClient {
  private readonly conn: CrmConn | null;
  private readonly allowed: readonly string[] | null;
  private readonly sendTimeoutMs: number;

  constructor(env: CrmLineEnv | null, opts: CrmClientOpts = {}) {
    this.conn = env && connOf(env, opts);
    this.allowed = opts.allowed ?? null;
    this.sendTimeoutMs = opts.timeoutMs ?? SEND_TIMEOUT_MS;
  }

  configured(): boolean {
    return this.conn !== null;
  }

  /** A report on the old script's flow (waba-report.ts) is two calls: the PDF, its template. */
  sendTemplate(input: TemplateSend): Promise<WaSent> {
    const report = crmReportBodies(input);
    if (!report) return this.send(input.to, () => crmTemplateBody(input));
    return sendReport({
      document: () => this.send(input.to, () => report.document),
      template: () => this.send(input.to, () => report.template),
    });
  }

  /** replyTo is ignored: the CRM's reply_to_message_id is its own uuid, never a wamid. */
  sendText(input: { to: string; text: string; replyTo?: string | null }): Promise<WaSent> {
    return this.send(input.to, () => crmTextBody(input));
  }

  sendDocument(input: MediaSend): Promise<WaSent> {
    return this.send(input.to, () => crmMediaBody(input));
  }

  /**
   * A body already in the CRM's shape (docs/19 «script relay»): the same allow-list, call and
   * wamid parse as every other send of this line.
   */
  sendBody(body: CrmBody): Promise<WaSent> {
    return this.send(body.to, () => body);
  }

  /** The CRM owns the conversation (and its read receipts): nothing to do. */
  async markRead(): Promise<void> {
    this.connection();
  }

  /** The CRM's rows, re-synced from Meta first (slow) unless `stored`. */
  async getTemplates(how?: 'stored'): Promise<MetaTemplate[]> {
    return crmTemplates(this.connection(), how).catch(older('the template list'));
  }

  /** Created through the CRM's submit. A rejected one is edited in the CRM (no edit in its API). */
  async submitTemplate(template: TemplateRow): Promise<{ metaId: string; status: string }> {
    if (template.status === 'rejected' && template.meta_id) throw crmUnsupported('editing a rejected template');
    return crmSubmit(this.connection(), template).catch(older('template submit'));
  }

  canUploadSamples(): boolean {
    return false;
  }

  uploadSample(): Promise<string> {
    return Promise.reject(crmUnsupported('sample upload'));
  }

  getMedia(): Promise<{ bytes: Uint8Array; mime: string }> {
    return Promise.reject(crmUnsupported('inbound media'));
  }

  private async send(to: string, build: () => CrmBody): Promise<WaSent> {
    const c = { ...this.connection(), timeoutMs: this.sendTimeoutMs };
    if (!recipientAllowed(this.allowed, to)) throw new WaError('recipient not allowed', { code: WA_ERROR.recipientNotAllowed, status: 0 });
    const body = build();
    const data = await crmJson(c, { path: 'messages', method: 'POST', body }).catch((e: unknown) => {
      throw sentAs(e, body);
    });
    const sent = sentSchema.safeParse(data);
    // A 2xx means the CRM sent it: without the wamid it cannot be matched, and a resend would duplicate it.
    if (!sent.success) throw new WaError('the CRM answered without a whatsapp_message_id', { code: null, status: 201, uncertain: true });
    return { waMessageId: sent.data.whatsapp_message_id };
  }

  private connection(): CrmConn {
    if (!this.conn) throw new WaError('WhatsApp is not configured', { code: null, status: 0 });
    return this.conn;
  }
}
