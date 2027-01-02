import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { SalesFamilyRepo } from '@/modules/sales/sales-money/shared/sales-family.repo';

describe('SalesFamilyQueries', () => {
  it('studentsOfPhone: the children of the family of the chat number (main or second), oldest first', async () => {
    const family = { id: 'g1', name: 'أم سهيلة', tz: 'Asia/Riyadh', phone_e164: '+966551110000' };
    const t = fakeDb({
      guardian_phones: [{ data: { guardian: family } }],
      students: [
        { data: [{ id: 's1', code: 'AB-1', name: 'س', status: 'trial', teacher_id: null }] },
      ],
    });
    const rows = await new SalesFamilyRepo(t.db).studentsOfPhone('+966552220000');
    expect(rows).toEqual([
      { id: 's1', code: 'AB-1', name: 'س', status: 'trial', teacher_id: null },
    ]);
    expect(t.argsOf('guardian_phones', 'eq')).toEqual(['phone_e164', '+966552220000']);
    expect(t.argsOf('students', 'eq')).toEqual(['guardian_id', 'g1']);
  });

  it('studentsOfPhone: a lead or an unknown number → [] without reading students', async () => {
    const t = fakeDb({ guardian_phones: [{ data: null }] });
    expect(await new SalesFamilyRepo(t.db).studentsOfPhone('+966559990000')).toEqual([]);
    expect(t.trips).toEqual(['guardian_phones']);
  });

  it('phonesOf: every number of the student’s family; [] for an unknown student', async () => {
    const phones = [{ phone_e164: '+966551110000' }, { phone_e164: '+966552220000' }];
    const t = fakeDb({ students: [{ data: { guardian: { phones } } }, { data: null }] });
    const q = new SalesFamilyRepo(t.db);
    expect(await q.phonesOf('s1')).toEqual(['+966551110000', '+966552220000']);
    expect(t.argsOf('students', 'eq')).toEqual(['id', 's1']);
    expect(await q.phonesOf('x')).toEqual([]);
  });

  it('familyPhone: 404 for an unknown student', async () => {
    const t = fakeDb({
      students: [{ data: null }, { data: { guardian: { phone_e164: '+966551110000' } } }],
    });
    const q = new SalesFamilyRepo(t.db);
    await expect(q.familyPhone('x')).rejects.toThrow();
    expect(await q.familyPhone('s1')).toBe('+966551110000');
  });

  it('studentStatus: the status right now; 404 when missing', async () => {
    const t = fakeDb({ students: [{ data: { status: 'active' } }, { data: null }] });
    const q = new SalesFamilyRepo(t.db);
    expect(await q.studentStatus('s1')).toBe('active');
    await expect(q.studentStatus('x')).rejects.toThrow();
  });

  it('linkPackages: the packages with an open, unexpired link; no read for none', async () => {
    const now = new Date('2026-10-29T10:00:00Z');
    const t = fakeDb({
      payment_links: [
        {
          data: [
            { subscription_id: 'sub1', renewal: null },
            { subscription_id: null, renewal: null },
          ],
        },
      ],
    });
    const q = new SalesFamilyRepo(t.db);
    expect(await q.linkPackages(['sub1', 'sub2'], now)).toEqual(['sub1']);
    expect(t.argsOf('payment_links', 'in')).toEqual(['subscription_id', ['sub1', 'sub2']]);
    expect(t.argsOf('payment_links', 'eq')).toEqual(['status', 'open']);
    const live = `expires_at.gt.${now.toISOString()},processing.is.true`;
    expect(t.argsOf('payment_links', 'or')).toEqual([live]);
    expect(await q.linkPackages([])).toEqual([]);
    expect(t.trips).toEqual(['payment_links']);
  });

  it('linkPackages: the package of an automatic link is left out, so a transfer can pay it, unless its own payment is on its way', async () => {
    const t = fakeDb({
      payment_links: [
        {
          data: [
            { subscription_id: 'by-hand', renewal: null },
            { subscription_id: 'automatic', renewal: { link_id: 'l1' }, processing: false },
            { subscription_id: 'being-paid', renewal: { link_id: 'l2' }, processing: true },
          ],
        },
      ],
    });
    const linked = await new SalesFamilyRepo(t.db).linkPackages(['by-hand', 'automatic']);
    expect(linked).toEqual(['by-hand', 'being-paid']);
    expect(t.argsOf('payment_links', 'select')).toEqual([
      'subscription_id, processing, renewal:package_renewals!package_renewals_link_id_fkey(link_id)',
    ]);
  });
});

describe('SalesFamilyRepo error paths: the answer a failed query gives today', () => {
  it('a unique violation is 409 duplicate', async () => {
    const { db } = fakeDb({ students: [{ error: PG_ERRORS.unique }] });
    expect(await answerOfRejection(new SalesFamilyRepo(db).studentStatus('s1'))).toEqual({
      status: 409,
      body: { message: 'duplicate' },
    });
  });

  it('any other error is a 500 naming the code', async () => {
    const { db } = fakeDb({ students: [{ error: PG_ERRORS.other }] });
    expect(await answerOfRejection(new SalesFamilyRepo(db).studentStatus('s1'))).toEqual({
      status: 500,
      body: 'db error XX000: boom',
    });
  });
});
