import { quickReplyIntent, STOP_FRAGMENTS } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { readChunked, readChunkedAll } from '@/common/db/read-all';
import { NOT_A_REACTION } from '@/modules/messaging/whatsapp';
import type { FamilyChild, FamilyMessage } from './store.types';

const MESSAGE_COLUMNS =
  'id, direction, status, error_code, phone_e164, line, created_at, body, template_key, template_params, dedup_key, created_by, sent_by_teacher_id, lesson_id, media_mime, media_name, interactive_payload' as const;
const PAYMENT_COLUMNS =
  'created_at, subscription:subscriptions!inner(student:students!inner(guardian_id))' as const;
/** The newest texts that may be a stop; the filter is wider than the phrases. */
const STOP_TEXTS = 200;
const STOP_FILTER = STOP_FRAGMENTS.map((piece) => `body.ilike."*${piece}*"`).join(',');

function grouped<T>(rows: readonly T[], keyOf: (row: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const row of rows) groups.set(keyOf(row), [...(groups.get(keyOf(row)) ?? []), row]);
  return groups;
}

const valuesOf = <T>(groups: Map<string, T[]>, value: (row: T) => string): Map<string, string[]> =>
  new Map([...groups].map(([key, rows]) => [key, rows.map(value)]));

/** What is read about families, many at once (service role; the job and an admin's list ask). */
@Injectable()
export class FamilyReadsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Every number of each family, the main one first. */
  async phones(guardianIds: readonly string[]): Promise<Map<string, string[]>> {
    const data = await readChunked(guardianIds, (chunk) =>
      this.db
        .from('guardian_phones')
        .select('guardian_id, phone_e164')
        .in('guardian_id', chunk)
        .order('is_primary', { ascending: false })
        .order('created_at'),
    );
    const byFamily = grouped(data, (row) => row.guardian_id);
    return valuesOf(byFamily, (row) => row.phone_e164);
  }

  children(guardianIds: readonly string[]): Promise<FamilyChild[]> {
    return readChunked(guardianIds, (chunk) =>
      this.db.from('students').select('id, name, guardian_id').in('guardian_id', chunk),
    );
  }

  /** Both ways on these numbers, oldest first, without reactions, edits and revokes. */
  messages(phones: readonly string[], since: string): Promise<FamilyMessage[]> {
    return readChunkedAll(phones, (chunk, from, to) =>
      this.db
        .from('messages')
        .select(MESSAGE_COLUMNS)
        .in('phone_e164', chunk)
        .gte('created_at', since)
        .or(NOT_A_REACTION)
        .order('created_at')
        .order('id')
        .range(from, to),
    );
  }

  /** When each family's payments were entered; a receipt before one of them is settled. */
  async paymentTimes(
    guardianIds: readonly string[],
    since: string,
  ): Promise<Map<string, string[]>> {
    const data = await readChunked(guardianIds, (chunk) =>
      this.db
        .from('payments')
        .select(PAYMENT_COLUMNS)
        .eq('kind', 'payment')
        .in('subscription.student.guardian_id', chunk)
        .gte('created_at', since),
    );
    const byFamily = grouped(data, (row) => row.subscription.student.guardian_id);
    return valuesOf(byFamily, (row) => row.created_at);
  }

  /**
   * The numbers that asked for no more messages: their lead is paused by them, converted or not,
   * or a text says so, also when an admin resumed the lead since.
   */
  async stoppedPhones(phones: readonly string[]): Promise<Set<string>> {
    const [leads, texts] = await Promise.all([this.pausedLeads(phones), this.stopTexts(phones)]);
    const stops = texts.filter((m) => quickReplyIntent(m.body ?? '') === 'stop');
    return new Set([...leads, ...stops].map((row) => row.phone_e164));
  }

  private pausedLeads(phones: readonly string[]): Promise<{ phone_e164: string }[]> {
    return readChunked(phones, (chunk) =>
      this.db
        .from('leads')
        .select('phone_e164')
        .in('phone_e164', chunk)
        .eq('follow_up_paused_by', 'lead'),
    );
  }

  private stopTexts(
    phones: readonly string[],
  ): Promise<Pick<FamilyMessage, 'phone_e164' | 'body'>[]> {
    return readChunked(phones, (chunk) =>
      this.db
        .from('messages')
        .select('phone_e164, body')
        .in('phone_e164', chunk)
        .eq('direction', 'inbound')
        .or(STOP_FILTER)
        .order('created_at', { ascending: false })
        .limit(STOP_TEXTS),
    );
  }
}
