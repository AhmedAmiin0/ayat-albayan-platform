import { describe, expect, it } from 'vitest';
import type { StudentBalanceView } from '@ab/money';
import { fakeDb } from '@/common/db/testing/fake-db';
import type { PackagesService } from '@/modules/finance/subscriptions';
import {
  FamilyReadsRepo,
  RenewalCases,
  RenewalFactsService,
  RenewalReadsRepo,
  RenewalsRepo,
} from '@/modules/finance/stripe/renewals/store';
import { aWorld, OFF, QUEUED } from './job.fakes';
import { ago, aPackage, aRow, NOW } from './renewal.builder';

// The academy's old reminders wait in the queue for a template that is never approved. They are
// not about this job: it must neither send them nor end them.
const OLD_KEY = 'renewal_due:finished';
const outbound = {
  ...QUEUED,
  direction: 'outbound',
  phone_e164: '+966500000001',
  created_at: ago(9),
};
const OLD = { ...outbound, id: 'old', template_key: 'renewal_due', dedup_key: OLD_KEY };
const OURS = { ...outbound, id: 'ours', template_key: null, dedup_key: 'renewal_link:finished' };
const GUARDIAN = { id: 'guardian-1', tz: 'Asia/Riyadh', phone_e164: '+966500000001' };
const STUDENT = { id: 'student-1', name: 'Sara Omar', status: 'active', guardian: GUARDIAN };
const packages = {
  studentBalances: (students: readonly { id: string }[]) => {
    const view = { student_id: 'student-1', remaining: 0, current: null };
    const balance: StudentBalanceView = { ...view, packages: [aPackage()] };
    return Promise.resolve(students.map((s) => [s, balance] as const));
  },
} as unknown as PackagesService;

/** The real reads and writes, over a database whose every read of messages answers both rows. */
async function callsOf(row: ReturnType<typeof aRow>, over: Parameters<typeof aWorld>[0]) {
  const fake = fakeDb({
    package_renewals: [{ data: [row] }],
    subscriptions: [{ data: [{ id: 'finished', student: STUDENT }] }],
    messages: Array.from({ length: 9 }, () => ({ data: [OLD, OURS] })),
  });
  const reads = new RenewalReadsRepo(fake.db);
  const facts = new RenewalFactsService(reads, new FamilyReadsRepo(fake.db), packages);
  const real = { rows: new RenewalsRepo(fake.db), cases: new RenewalCases(facts, reads) };
  const { job } = aWorld(over, real);
  await job.runOnce(NOW);
  return fake;
}

describe('the old reminders in the queue', () => {
  it.each([
    ['a row that waits', aRow(), {}],
    ['a row that closes', aRow({ found_at: ago(50) }), {}],
    ['a row with the switch off', aRow(), { rule: OFF }],
    ['a link that failed, with the switch off', aRow({ state: 'link_sent' }), { rule: OFF }],
  ])('%s: no call on the messages names them', async (_name, row, over) => {
    const { calls, trips } = await callsOf(row, over);
    expect(trips).toContain('messages');
    const onMessages = calls.filter((c) => c.table === 'messages').map((c) => c.args);
    expect(JSON.stringify(onMessages)).not.toContain('renewal_due');
  });

  it('withdrawing ends our own three keys only', async () => {
    const { calls } = await callsOf(aRow(), { rule: OFF });
    const at = calls.findIndex((c) => c.table === 'messages' && c.method === 'update');
    const ours = ['renewal_link:finished', 'package_finished:finished', 'renewal_reply:finished'];
    expect(calls[at + 1]).toMatchObject({ method: 'in', args: ['dedup_key', ours] });
  });
});
