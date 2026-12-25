import type { MarketingState } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { AuditService } from '@/common/audit/audit.service';
import { marketingStateOf } from './opt-outs.mapper';
import { OptOutsRepo } from './opt-outs.repo';
import type { MarketingStops, OpenStop, OptOutWrite } from '@/common/rules/marketing';

const whatsapp = (ids: readonly string[]) =>
  ids.map((externalId) => ({ channel: 'whatsapp' as const, externalId }));

/** The marketing stops of WhatsApp phones: read, stop, allow; every write audited. */
@Injectable()
export class OptOutsService implements MarketingStops {
  constructor(
    private readonly repo: OptOutsRepo,
    private readonly audit: AuditService,
  ) {}

  open(ids: readonly string[]): Promise<OpenStop[]> {
    return ids.length === 0 ? Promise.resolve([]) : this.repo.openFor(whatsapp(ids));
  }

  async state(ids: readonly string[]): Promise<MarketingState> {
    return marketingStateOf(await this.open(ids));
  }

  async stop(write: OptOutWrite): Promise<void> {
    if (write.ids.length === 0) return;
    const opened = await this.repo.stop(write);
    await this.record(write, { action: 'marketing_stopped', after: { opened } });
  }

  async allow(write: OptOutWrite): Promise<void> {
    if (write.ids.length === 0) return;
    const ended = await this.repo.allow(write);
    const after: Record<string, string | number> = { ended };
    if (write.note !== undefined) after.note = write.note;
    await this.record(write, { action: 'marketing_allowed', after });
  }

  private record(
    write: OptOutWrite,
    entry: { action: string; after: Record<string, string | number> },
  ): Promise<void> {
    return this.audit.record({
      actorId: write.byId,
      ...write.target,
      action: entry.action,
      after: { source: write.source, ...entry.after },
    });
  }
}
