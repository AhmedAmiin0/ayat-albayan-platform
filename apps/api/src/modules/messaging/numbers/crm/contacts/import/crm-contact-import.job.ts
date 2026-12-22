import { Injectable, Logger } from '@nestjs/common';
import { Ticker, TickerJob } from '@/common/jobs';
import { BackgroundJob } from '@/config/role/background-job';
import {
  CrmImportsRepo,
  type CrmImportRecord,
} from '@/modules/messaging/numbers/crm/contacts/store';
import { CrmSectionGate } from '@/modules/messaging/numbers/crm/gate';
import { CrmImportApplier } from './crm-import.applier';
import { CrmImportPlanner } from './crm-import.planner';
import { settingsOf } from './rows';

const FIRST_RUN_MS = 60_000;
const EVERY_MS = 5 * 60_000;

// poll: a kick lost to a worker restart or handover leaves an import running; the timer resumes it.
/**
 * The import's run (docs/77-crm-contacts-plan «Import»), kicked by POST …/run: it plans again
 * with the SAME planner as the preview, then the applier writes it, so a retry or a second
 * click adds nothing twice. Imports go one after another. A failure stores its totals and
 * tells contact.import_finished too; POST …/run continues it with the rows still pending.
 * Nothing is sent; a cell is never logged (a failure logs the import id and the error's name).
 */
@BackgroundJob({ name: 'contact-import', kick: 'kick' })
@Injectable()
export class CrmContactImportJob extends TickerJob {
  private readonly log = new Logger(CrmContactImportJob.name);
  protected readonly ticker = new Ticker({
    name: CrmContactImportJob.name,
    firstMs: FIRST_RUN_MS,
    everyMs: EVERY_MS,
    run: () => this.runOnce(),
    timer: 'kick',
  });

  constructor(
    private readonly gate: CrmSectionGate,
    private readonly imports: CrmImportsRepo,
    private readonly planner: CrmImportPlanner,
    private readonly applier: CrmImportApplier,
  ) {
    super();
  }

  kick(): Promise<void> {
    return this.ticker.kick();
  }

  /** Every running import, one after another; none while the contacts section is off. */
  async runOnce(now = new Date()): Promise<void> {
    if (!(await this.gate.on('contacts'))) return;
    const running = await this.imports.running();
    await running.reduce<Promise<void>>(
      (before, record) => before.then(() => this.carry(record, now)),
      Promise.resolve(),
    );
  }

  private async carry(record: CrmImportRecord, now: Date): Promise<void> {
    try {
      const settings = settingsOf(record);
      if (settings === null) throw new Error('contact import: no saved settings');
      await this.applier.apply(await this.planner.plan(record, settings), now);
      await this.imports.finish(record.id, 'finished');
    } catch (e) {
      this.log.warn(
        `contact import ${record.id} failed (${e instanceof Error ? e.name : 'error'})`,
      );
      await this.imports.finish(record.id, 'failed');
    }
  }
}
