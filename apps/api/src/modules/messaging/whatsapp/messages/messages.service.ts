import { isBroadcastRow, isHoldFailure, type MessageView } from '@ab/shared';
import { WA_LINES } from '@ab/catalog';
import { Injectable, NotFoundException } from '@nestjs/common';
import { MessageSender } from '@/modules/messaging/whatsapp/sender/message.sender';
import { overlayNumbers } from '@/common/configuration/integrations/numbers-overlay';
import { lineEnvs, loadEnv } from '@/config/env/env';
import { MessageViews } from './message.views';
import { needsManualSend, type MessageRow } from './message.mapper';
import { MessagesRepo } from './messages.repo';
import { refusalOf, type RetryRow } from '@/modules/messaging/whatsapp/sender/retry-refusal';
import { httpError } from '@/common/http/errors';

/** A held text that failed (reopen_*): its 7-day hold starts again from this retry (11-06). */
const restartOf = (code: string | null): Date | null => (isHoldFailure(code) ? new Date() : null);
function lineEnv(line: MessageRow['line']) {
  const sending = WA_LINES.find((l) => l === line);
  return sending ? lineEnvs(loadEnv())[sending] : null;
}
/** As crm-confirm decides it (crmPlaces): the row's number's driver when known, else its line's. */
function viaCrm(row: Pick<MessageRow, 'line' | 'number_id'>): boolean {
  const number = overlayNumbers()?.find((n) => n.id === row.number_id);
  return (number ? number.env : lineEnv(row.line))?.provider === 'crm';
}

export interface MessageChange {
  before: RetryRow;
  view: MessageView;
}

/** M1 retry, M2 sent-manually, M3 hand-off (R-MSG-03, docs/12 §4); the controller audits them. */
@Injectable()
export class MessagesService {
  constructor(
    private readonly queries: MessagesRepo,
    private readonly views: MessageViews,
    private readonly sender: MessageSender,
  ) {}

  /**
   * Only a failed row that can still succeed goes back to the queue (attempts 0, error cleared) and
   * the sender runs now; otherwise 409 with the refusal (retry-refusal) and nothing is touched.
   */
  async retry(id: string, opts: { automaticOn: boolean }): Promise<MessageChange> {
    const before = await this.row(id);
    const notRetryable = () => httpError(409, 'not_retryable', { status: before.status });
    const ctx = { ...opts, now: new Date(), viaCrm: viaCrm(before) };
    const refusal = refusalOf(before, ctx);
    if (refusal) throw httpError(409, refusal, { status: before.status });
    const after = await this.queries.requeue(id, restartOf(before.error_code));
    if (!after) throw notRetryable();
    void this.sender.kick();
    return { before, view: await this.views.view(after) };
  }

  /** The admin sent it from their own WhatsApp (the wa.me link): never sent again. */
  async sentManually(id: string): Promise<MessageChange> {
    const before = await this.manualRow(id);
    const notManual = () => httpError(409, 'not_manual', { status: before.status });
    if (!needsManualSend(before)) throw notManual();
    const after = await this.queries.markSentManually(id, new Date());
    if (!after) throw notManual();
    return { before, view: await this.views.view(after) };
  }

  /**
   * The admin opened wa.me for it: the sender holds it until they confirm (M2) or undo (M1).
   * A sent file cannot ride along in wa.me: 409 media_handoff (retry stays allowed).
   */
  async handOff(id: string): Promise<MessageChange> {
    const before = await this.manualRow(id);
    const notManual = () => httpError(409, 'not_manual', { status: before.status });
    if (!needsManualSend(before)) throw notManual();
    if (before.media_path) throw httpError(409, 'media_handoff');
    const after = await this.queries.handOff(id);
    if (!after) throw notManual();
    return { before, view: await this.views.view(after) };
  }

  /** A campaign row is never sent by hand either (rule 12): 409 broadcast_row. */
  private async manualRow(id: string): Promise<RetryRow> {
    const row = await this.row(id);
    if (isBroadcastRow(row)) throw httpError(409, 'broadcast_row', { status: row.status });
    return row;
  }

  private async row(id: string): Promise<RetryRow> {
    const row = await this.queries.get(id);
    if (!row) throw new NotFoundException({ code: 'message_not_found', message: 'message_not_found' });
    return row;
  }
}
