import { ar } from '@/common/infra/i18n/server-text';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { sleep } from '@/common/infra/cache/sleep';
import { PushService } from '@/common/push/push.service';
import { CrmConfirm } from '@/modules/messaging/webhook/crm-confirm';
import { ExternalStatus } from '@/modules/messaging/webhook/external/external-status';
import type { EchoEvent, StatusEvent } from '@/modules/messaging/webhook/webhook.events';
import { WebhookRepo, type OutboundRow } from '@/modules/messaging/webhook/shared/webhook.repo';
import { renewalFailsAlone } from '@/modules/messaging/whatsapp';
import { deliveryPatch } from './status-retry';

const TEMPLATE_NAMES: Record<string, string> = ar.templates.names;
/** How much of a session text names it in the reminder_failed push. */
const EXCERPT = 40;
/** The pause before an early failure is looked up again: the CRM's answer may come after it. */
const EARLY_FAILURE_MS = 10_000;

/** The CRM sends each status once, so a failure for an id we do not hold yet never comes again. */
const reportedOnce = (e: StatusEvent): boolean => e.crm !== undefined && e.status === 'failed';

/** «{template}» of the reminder_failed push: the template's Arabic name, else the text's start. */
export function failedLabel(row: Pick<OutboundRow, 'template_key' | 'body'>): string {
  if (row.template_key) return TEMPLATE_NAMES[row.template_key] ?? row.template_key;
  return (row.body ?? '').slice(0, EXCERPT);
}

/**
 * Meta delivery statuses → our outbound rows (R-MSG-05), matched by wa_message_id. A status for a
 * wamid we hold no row for is ignored, except on a Kapso number (staff also send from Kapso's
 * inbox: the message is read back and stored first, external/) and from the CRM's webhook (a
 * timed-out send it did make is confirmed, crm-confirm/; a failure is looked up once more, after
 * the id had time to be stored); later statuses move it forward here.
 * failed → reminder_failed push (only for a row we had, never a renewal that failed alone: its job
 * follows it up); a failure with Meta's outage code is queued again first (status-retry.ts), so the
 * push comes only once its tries are spent.
 */
@Injectable()
export class StatusService {
  private readonly log = new Logger(StatusService.name);
  wait: (ms: number) => Promise<void> = sleep; // EARLY_FAILURE_MS; tests replace it

  constructor(
    private readonly queries: WebhookRepo,
    private readonly push: PushService,
    private readonly external: ExternalStatus,
    @Inject(CrmConfirm) private readonly crm: CrmConfirm,
  ) {}

  async handle(e: StatusEvent): Promise<void> {
    const held = await this.settle(e);
    if (!held && reportedOnce(e)) void this.lookAgain(e);
  }

  /** Off the request: the CRM has its answer already, so a failure here is only logged. */
  private async lookAgain(e: StatusEvent): Promise<void> {
    const id = `…${e.waMessageId.slice(-4)}`;
    try {
      await this.wait(EARLY_FAILURE_MS);
      if (await this.settle(e)) return;
      this.log.log(
        `crm failure ${e.errorCode ?? 'unknown'} for ${id}: no message of ours, dropped`,
      );
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      this.log.error(`crm failure for ${id} not recorded: ${reason}`);
    }
  }

  /** Moves the row that holds this message id; false = no row holds it. */
  private async settle(e: StatusEvent): Promise<boolean> {
    // Two tries: the compare-and-set loses only when another status landed meanwhile.
    for (let attempt = 0; attempt < 2; attempt++) {
      const row = await this.queries.outboundByWaId(e.waMessageId);
      if (row) {
        if (await this.move(row, e)) return true;
        continue;
      }
      // Stored (with this status) or found stored: the next pass moves it on if it is behind.
      if (attempt > 0 || !(await this.adopt(e))) return false;
    }
    return true;
  }

  /** The CRM's status confirms a timed-out send; any other is read back from Kapso (or ignored). */
  private adopt(e: StatusEvent): Promise<boolean> {
    return e.crm ? this.crm.adopt(e) : this.external.adopt(e);
  }

  /** false = another status landed meanwhile (compare-and-set lost): read the row again. */
  private async move(row: OutboundRow, e: StatusEvent): Promise<boolean> {
    const patch = deliveryPatch(row, e);
    if (!patch) return true;
    if (!(await this.queries.moveStatus({ id: row.id, from: row.status, patch }))) return false;
    // Only for a message we sent: one sent outside the app (attempts 0) never pushes.
    const ours = patch.status === 'failed' && row.attempts > 0;
    if (ours && !renewalFailsAlone(row, patch)) await this.pushFailed(row, e.waMessageId);
    return true;
  }

  /** A message sent from the WhatsApp Business app (smb_message_echoes): stored like one from Kapso's inbox. */
  async echo(e: EchoEvent): Promise<void> {
    await this.external.echo(e);
  }

  /** Keyed by the send (wamid), so a row that fails again after the admin's retry pushes again. */
  private async pushFailed(row: OutboundRow, waMessageId: string): Promise<void> {
    const name = row.guardians?.name ?? row.leads?.name ?? row.phone_e164;
    await this.push.notifyAdmins('reminder_failed', {
      subject: `${row.id}:${waMessageId}`,
      vars: { template: failedLabel(row), name },
      data: { phone: row.phone_e164, messageId: row.id },
    });
  }
}
