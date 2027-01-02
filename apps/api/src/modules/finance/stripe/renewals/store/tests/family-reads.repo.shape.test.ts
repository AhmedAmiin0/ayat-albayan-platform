import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { FamilyReadsRepo } from '@/modules/finance/stripe/renewals/store/family-reads.repo';
import { ago } from '@/modules/finance/stripe/renewals/tests/renewal.builder';
import { PHONE, wrote } from './family-message.builder';

const SECOND = '+966500000002';
const boom = { code: 'XX000', message: 'boom' };

function reads(table: string, data: unknown[]) {
  const fake = fakeDb({ [table]: [{ data }] });
  const all = (method: string) => fake.calls.filter((c) => c.method === method).map((c) => c.args);
  return { ...fake, all, repo: new FamilyReadsRepo(fake.db) };
}

describe('FamilyReadsRepo: one query per table, whatever the number of families', () => {
  it('phones: every number, by family, the main one first', async () => {
    const { repo, trips, all } = reads('guardian_phones', [
      { guardian_id: 'g1', phone_e164: PHONE },
      { guardian_id: 'g1', phone_e164: SECOND },
      { guardian_id: 'g2', phone_e164: '+966500000003' },
    ]);
    const phones = await repo.phones(['g1', 'g2']);
    expect(phones).toEqual(
      new Map([
        ['g1', [PHONE, SECOND]],
        ['g2', ['+966500000003']],
      ]),
    );
    expect(trips).toEqual(['guardian_phones']);
    expect(all('in')).toEqual([['guardian_id', ['g1', 'g2']]]);
    expect(all('order')).toEqual([['is_primary', { ascending: false }], ['created_at']]);
  });

  it('children: every child of the families', async () => {
    const child = { id: 's1', name: 'سارة', guardian_id: 'g1' };
    const { repo, trips, all } = reads('students', [child]);
    expect(await repo.children(['g1'])).toEqual([child]);
    expect(trips).toEqual(['students']);
    expect(all('in')).toEqual([['guardian_id', ['g1']]]);
  });

  it('messages: both ways, since a time, oldest first, without reactions and edits', async () => {
    const { repo, trips, all } = reads('messages', [wrote('نعم')]);
    expect(await repo.messages([PHONE, SECOND], ago(5))).toEqual([wrote('نعم')]);
    expect(trips).toEqual(['messages']);
    expect(all('in')).toEqual([['phone_e164', [PHONE, SECOND]]]);
    expect(all('gte')).toEqual([['created_at', ago(5)]]);
    expect(all('order')).toEqual([['created_at'], ['id']]);
    expect(String(all('or')[0]?.[0])).toContain('not.in.(reaction,edit,revoke)');
    expect(all('select')[0]?.[0]).not.toContain('*');
  });

  it('paymentTimes: when a payment of each family was entered, no refund', async () => {
    const entered = (at: string, guardian_id: string) => ({
      created_at: at,
      subscription: { student: { guardian_id } },
    });
    const { repo, trips, all } = reads('payments', [entered(ago(3), 'g1'), entered(ago(1), 'g1')]);
    const times = await repo.paymentTimes(['g1', 'g2'], ago(9));
    expect(times).toEqual(new Map([['g1', [ago(3), ago(1)]]]));
    expect(trips).toEqual(['payments']);
    expect(all('eq')).toEqual([['kind', 'payment']]);
    expect(all('in')).toEqual([['subscription.student.guardian_id', ['g1', 'g2']]]);
    expect(all('gte')).toEqual([['created_at', ago(9)]]);
  });

  it('no family: no query', async () => {
    const { repo, trips } = reads('messages', []);
    expect(await repo.messages([], ago(5))).toEqual([]);
    expect(await repo.stoppedPhones([])).toEqual(new Set());
    expect(trips).toEqual([]);
  });

  it('a failed read is an error, never an empty family', async () => {
    const { db } = fakeDb({ messages: [{ error: boom }] });
    await expect(new FamilyReadsRepo(db).messages([PHONE], ago(5))).rejects.toThrow('boom');
  });
});

describe('FamilyReadsRepo.stoppedPhones: who asked for no more messages', () => {
  const stopped = (leads: unknown[], texts: unknown[]) => {
    const fake = fakeDb({ leads: [{ data: leads }], messages: [{ data: texts }] });
    const all = (table: string, method: string) =>
      fake.calls.filter((c) => c.table === table && c.method === method).map((c) => c.args);
    return { ...fake, all, phones: new FamilyReadsRepo(fake.db).stoppedPhones([PHONE, SECOND]) };
  };

  it('a second number whose lead has no family: the number alone is asked', async () => {
    const { phones, trips, all } = stopped([{ phone_e164: SECOND }], []);
    expect(await phones).toEqual(new Set([SECOND]));
    expect(trips.toSorted()).toEqual(['leads', 'messages']);
    expect(all('leads', 'eq')).toEqual([['follow_up_paused_by', 'lead']]);
    expect(all('leads', 'in')).toEqual([['phone_e164', [PHONE, SECOND]]]);
  });

  it('a stop whose lead an admin resumed: the text still says it', async () => {
    const { phones, all } = stopped([], [{ phone_e164: PHONE, body: 'وقف الرسائل' }]);
    expect(await phones).toEqual(new Set([PHONE]));
    expect(all('messages', 'eq')).toEqual([['direction', 'inbound']]);
    expect(all('messages', 'order')).toEqual([['created_at'], ['id']]);
    expect(all('messages', 'limit')).toEqual([]);
    const filter = String(all('messages', 'or')[0]?.[0]);
    expect(filter).toContain('body.ilike."*وقف*"');
    expect(filter).toContain('body.ilike."*لغاء الا*"');
    expect(filter.split(',')).toHaveLength(7);
  });

  it('a stop behind more than a page of everyday texts that hold the same piece', async () => {
    const everyday = { phone_e164: SECOND, body: 'وقفنا عند سورة الملك' };
    const page = Array.from({ length: 1000 }, () => everyday);
    const texts = [{ data: page }, { data: [{ phone_e164: PHONE, body: 'وقف الرسائل' }] }];
    const { db } = fakeDb({ leads: [{ data: [] }], messages: texts });
    const phones = await new FamilyReadsRepo(db).stoppedPhones([PHONE, SECOND]);
    expect(phones).toEqual(new Set([PHONE]));
  });

  it('a text that only holds a piece of a stop is none', async () => {
    const { phones } = stopped([], [{ phone_e164: PHONE, body: 'السيارة توقفت' }]);
    expect(await phones).toEqual(new Set());
  });
});
