import type { WaLine } from '@ab/catalog';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { done } from '@/common/db/errors';
import {
  LINE_INBOUND,
  ReopenLineRepo,
} from '@/modules/messaging/whatsapp/sender/window/reopen-line';

/** The one write of a «wait» verdict and the window read of a job's text. */
@Injectable()
export class AtSendRepo {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly lines: ReopenLineRepo,
  ) {}

  /** The queued row comes due again at `until`. */
  async reschedule(id: string, until: Date): Promise<void> {
    const due = { scheduled_for: until.toISOString() };
    done(await this.db.from('messages').update(due).eq('id', id).eq('status', 'queued'));
  }

  /** When the person last wrote to this line's number; null = never. */
  async lastInboundAt(phone: string, line: WaLine): Promise<string | null> {
    const seen = (await this.lines.inbounds([phone])).get(phone);
    return seen?.[LINE_INBOUND[line]] ?? null;
  }
}
