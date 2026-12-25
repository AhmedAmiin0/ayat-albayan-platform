import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe } from '@/common/db/errors';
import { readChunked } from '@/common/db/read-all';
import type { OpenStop, OptOutAddress, OptOutWrite } from '@/common/rules/marketing';

const OPEN = 'channel, external_id, source, created_at';
const unique = <T>(items: readonly T[]): T[] => [...new Set(items)];
const sameAddress = (row: OpenStop, a: OptOutAddress): boolean =>
  row.channel === a.channel && row.external_id === a.externalId;

/** message_opt_outs (migrations 20261231000100, 500): service role only. */
@Injectable()
export class OptOutsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The open marketing stops of these addresses: one read per 100 ids (open-stop index). */
  async openFor(addresses: readonly OptOutAddress[]): Promise<OpenStop[]> {
    const channels = unique(addresses.map((a) => a.channel));
    const ids = unique(addresses.map((a) => a.externalId));
    const found = await readChunked(ids, (chunk) =>
      this.db
        .from('message_opt_outs')
        .select(OPEN)
        .in('channel', channels)
        .in('external_id', chunk)
        .eq('topic', 'marketing')
        .is('ended_at', null)
        .limit(chunk.length * channels.length),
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
