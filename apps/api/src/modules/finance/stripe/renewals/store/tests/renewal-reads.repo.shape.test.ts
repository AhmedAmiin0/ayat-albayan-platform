import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { uuidFor } from '@/modules/finance/stripe/links/link-ids';
import { RenewalReadsRepo } from '@/modules/finance/stripe/renewals/store/renewal-reads.repo';
import { ago, NOW } from '@/modules/finance/stripe/renewals/tests/renewal.builder';

const REQUEST = uuidFor('renewal:p1');

function reads(table: string, data: unknown[]) {
  const fake = fakeDb({ [table]: [{ data }] });
  const all = (method: string) => fake.calls.filter((c) => c.method === method).map((c) => c.args);
  return { ...fake, all, repo: new RenewalReadsRepo(fake.db) };
}

describe('RenewalReadsRepo: one query per read, whatever the number of packages', () => {
  it('students: the child and the guardian of each finished package', async () => {
    const student = { id: 's1', name: 'سارة', status: 'active', guardian: { id: 'g1' } };
    const { repo, trips, all } = reads('subscriptions', [{ id: 'p1', student }]);
    expect(await repo.students(['p1', 'p2'])).toEqual(new Map([['p1', student]]));
    expect(trips).toEqual(['subscriptions']);
    expect(all('in')).toEqual([['id', ['p1', 'p2']]]);
  });

  it('ownPackages: found by the request id of the link, by the finished package', async () => {
    const { repo, trips, all } = reads('subscriptions', [
      { id: 'own', client_request_id: REQUEST },
    ]);
    expect(await repo.ownPackages(['p1', 'p2'])).toEqual(new Map([['p1', 'own']]));
    expect(trips).toEqual(['subscriptions']);
    expect(all('in')).toEqual([['client_request_id', [REQUEST, uuidFor('renewal:p2')]]]);
  });

  it('links: found by the same request id, so a link whose row was not moved is seen too', async () => {
    const link = { id: 'l1', client_request_id: REQUEST, status: 'open' };
    const { repo, trips, all } = reads('payment_links', [link]);
    expect(await repo.links(['p1', 'p2'])).toEqual(new Map([['p1', link]]));
    expect(trips).toEqual(['payment_links']);
    expect(all('in')).toEqual([['client_request_id', [REQUEST, uuidFor('renewal:p2')]]]);
  });

  it('pausedStudents: an open pause, also one that begins later', async () => {
    const { repo, all, calls } = reads('course_pauses', [{ student_id: 's1' }]);
    expect(await repo.pausedStudents(['s1', 's2'])).toEqual(new Set(['s1']));
    expect(all('is')).toEqual([['resumed_at', null]]);
    expect(calls.map((c) => c.method)).toEqual(['select', 'in', 'is']);
  });

  it('openLessonStudents: an ended lesson of the package without an outcome, for 30 days', async () => {
    const { repo, trips, all } = reads('lesson_students', [{ student_id: 's1' }]);
    expect(await repo.openLessonStudents(['s1', 's2'], NOW)).toEqual(new Set(['s1']));
    expect(trips).toEqual(['lesson_students']);
    expect(all('eq')).toContainEqual(['chargeable', true]);
    expect(all('eq')).toContainEqual(['lesson.package_rule.counted_on', 'package']);
    expect(all('in')).toEqual([
      ['student_id', ['s1', 's2']],
      ['lesson.status', ['scheduled', 'confirmed']],
    ]);
    expect(all('gte')).toEqual([['lesson.starts_at', ago(30 * 24)]]);
    expect(all('lte')).toEqual([['lesson.ends_at', NOW.toISOString()]]);
  });

  it('sent: our own three messages of each package, by their keys', async () => {
    const message = (dedup_key: string) => ({ dedup_key, status: 'sent' });
    const rows = [
      message('renewal_link:p1'),
      message('renewal_reply:p1'),
      message('package_finished:p2'),
    ];
    const { repo, trips, all } = reads('messages', rows);
    const sent = await repo.sent(['p1', 'p2']);
    expect(sent.get('p1')).toEqual({ link: rows[0], notice: null, reply: rows[1] });
    expect(sent.get('p2')).toEqual({ link: null, notice: rows[2], reply: null });
    expect(trips).toEqual(['messages']);
    const keys = all('in')[0]?.[1];
    expect(keys).toEqual([
      'renewal_link:p1',
      'package_finished:p1',
      'renewal_reply:p1',
      'renewal_link:p2',
      'package_finished:p2',
      'renewal_reply:p2',
    ]);
  });

  it('a failed read is an error', async () => {
    const { db } = fakeDb({ course_pauses: [{ error: { code: 'XX000', message: 'boom' } }] });
    await expect(new RenewalReadsRepo(db).pausedStudents(['s1'])).rejects.toThrow('boom');
  });
});
