import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows } from '@/common/db/errors';
import type { OpenStop, OptOutAddress, OptOutWrite } from '@/common/marketing';

const OPEN = 'channel, external_id, source, created_at';
/** A person has a handful of addresses; a read never asks for more. */
const MAX_ADDRESSES = 200;

const unique = <T>(items: readonly T[]): T[] => [...new Set(items)];
const sameAddress = (row: OpenStop, a: OptOutAddress): boolean =>
  row.channel === a.channel && row.external_id === a.externalId;

/** message_opt_outs (migrations 20261231000100, 500): service role only. */
@Injectable()
export class OptOutsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The open marketing stops of these addresses, in one read (message_opt_outs_open_key). */
  async openFor(addresses: readonly OptOutAddress[]): Promise<OpenStop[]> {
    const ids = unique(addresses.map((a) => a.externalId)).slice(0, MAX_ADDRESSES);
    const found = rows(
      await this.db
        .from('message_opt_outs')
        .select(OPEN)
        .in('channel', unique(addresses.map((a) => a.channel)))
        .in('external_id', ids)
        .eq('topic', 'marketing')
        .is('ended_at', null)
        .limit(MAX_ADDRESSES),
    );
    return found.filter((row) => addresses.some((a) => sameAddress(row, a)));
  }

  /** Opens a stop for each phone without one; how many were opened. */
  async stop(write: OptOutWrite): Promise<number> {
    const args = {
      p_channel: 'whatsapp',
      p_ids: [...write.ids],
      p_source: write.source,
      ...(write.byId ? { p_by: write.byId } : {}),
      ...(write.messageId ? { p_message: write.messageId } : {}),
    };
    return maybe(await this.db.rpc('message_opt_outs_stop', args));
  }

  /** Ends every open stop of these phones; how many were ended. */
  async allow(write: OptOutWrite): Promise<number> {
    const args = {
      p_channel: 'whatsapp',
      p_ids: [...write.ids],
      p_source: write.source,
      ...(write.byId ? { p_by: write.byId } : {}),
    };
    return maybe(await this.db.rpc('message_opt_outs_allow', args));
  }
}
