import type { TablesUpdate } from '@ab/db';
import { alertDedupKey } from '@ab/money';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { done, maybe, rows } from '@/common/db/errors';
import { readAll } from '@/common/db/read-all';
import type { RenewalRow, RenewalState } from '@/modules/finance/stripe/renewals/renewals.types';
import { RENEWAL_KEYS, SENDING } from '@/modules/messaging/whatsapp';
import { studentOwnerIds } from '@/modules/sales/sales';

const COLUMNS = 'subscription_id, state, why, link_id, told_why, found_at, changed_at' as const;
const WITHDRAWN = {
  status: 'failed',
  error_code: 'stale',
  error_text: 'package renewal withdrawn',
  next_attempt_at: null,
} as const;

const now = (): string => new Date().toISOString();

/** package_renewals, and the few rows beside it that only a renewal changes. */
@Injectable()
export class RenewalsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Notes the packages that finished since the last call; how many are new. */
  async note(on: boolean): Promise<number> {
    return maybe(await this.db.rpc('note_finished_packages', { p_on: on }));
  }

  /** Every row that is not closed. */
  open(): Promise<RenewalRow[]> {
    return readAll((from, to) =>
      this.db
        .from('package_renewals')
        .select(COLUMNS)
        .neq('state', 'closed')
        .order('found_at')
        .order('subscription_id')
        .range(from, to),
    );
  }

  async byLink(linkId: string): Promise<RenewalRow | null> {
    const read = this.db.from('package_renewals').select(COLUMNS).eq('link_id', linkId);
    return maybe(await read.maybeSingle());
  }

  /** Compare-and-set on the state; false when another run moved the row first. */
  async move(input: {
    id: string;
    from: RenewalState;
    to: RenewalState;
    linkId?: string;
  }): Promise<boolean> {
    const link = input.linkId ? { link_id: input.linkId } : {};
    const write = this.update(input.id, { state: input.to, changed_at: now(), ...link });
    return rows(await write.eq('state', input.from).select('subscription_id')).length > 0;
  }

  async close(id: string, why: string): Promise<void> {
    const closed = { state: 'closed', why, changed_at: now() };
    done(await this.update(id, closed).neq('state', 'closed'));
  }

  /** Deletes a row that is still waiting, so the package may start again. */
  async forget(id: string): Promise<void> {
    const row = this.db.from('package_renewals').delete().eq('subscription_id', id);
    done(await row.eq('state', 'waiting'));
  }

  /** changed_at stays: a silence is counted from the last step, not from a notice about it. */
  async told(id: string, why: string): Promise<void> {
    done(await this.update(id, { told_why: why }));
  }

  /**
   * Gives an open link without a package its package; false when it was no longer so. True also
   * when it holds this very one: «pay now» and the job may both attach it.
   */
  async attach(linkId: string, subscriptionId: string): Promise<boolean> {
    const write = this.openLink(linkId, { subscription_id: subscriptionId });
    const free = `subscription_id.is.null,subscription_id.eq.${subscriptionId}`;
    return rows(await write.or(free).select('id')).length > 0;
  }

  /** A new end for a link whose stored status is open, also when its time is over. */
  async renewLink(linkId: string, until: Date): Promise<boolean> {
    const write = this.openLink(linkId, { expires_at: until.toISOString() });
    return rows(await write.select('id')).length > 0;
  }

  /** The row's own messages that are still queued never leave; one being sent is let go. */
  async withdraw(id: string): Promise<void> {
    const keys = Object.values(RENEWAL_KEYS).map((prefix) => `${prefix}${id}`);
    done(
      await this.db
        .from('messages')
        .update(WITHDRAWN)
        .in('dedup_key', keys)
        .eq('status', 'queued')
        .is('created_by', null)
        .or(`error_code.is.null,error_code.neq.${SENDING}`),
    );
  }

  /** The finished package's tasks that the system closed are open again. */
  async reopenTasks(id: string): Promise<void> {
    const keys = [alertDedupKey('renewal', id), alertDedupKey('unpaid', id)];
    const tasks = this.db.from('admin_tasks').update({ done_at: null }).in('dedup_key', keys);
    done(await tasks.is('done_by', null));
  }

  /** The profile a link of this student is made by; null without any enabled admin. */
  async maker(studentId: string): Promise<string | null> {
    const owners = await studentOwnerIds(this.db, studentId);
    const may = owners.length === 0 ? [] : rows(await this.staff().in('id', owners));
    const owner = owners.find((id) => may.some((p) => p.id === id));
    return owner ?? (await this.oldestAdmin());
  }

  private staff() {
    const enabled = this.db.from('profiles').select('id').is('disabled_at', null);
    return enabled.in('role', ['sales', 'admin']);
  }

  private async oldestAdmin(): Promise<string | null> {
    const admins = this.staff().eq('role', 'admin').order('created_at').order('id');
    return maybe(await admins.limit(1).maybeSingle())?.id ?? null;
  }

  private update(id: string, patch: TablesUpdate<'package_renewals'>) {
    return this.db.from('package_renewals').update(patch).eq('subscription_id', id);
  }

  private openLink(id: string, patch: TablesUpdate<'payment_links'>) {
    const write = this.db.from('payment_links').update({ ...patch, updated_at: now() });
    return write.eq('id', id).eq('status', 'open');
  }
}
