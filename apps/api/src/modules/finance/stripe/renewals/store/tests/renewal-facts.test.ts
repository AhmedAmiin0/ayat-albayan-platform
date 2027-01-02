import { describe, expect, it } from 'vitest';
import type { RenewalFacts } from '@/modules/finance/stripe/renewals/renewals.types';
import { ago, aPackage, aRow, NOW } from '@/modules/finance/stripe/renewals/tests/renewal.builder';
import { storedFacts, STORED } from './facts.fakes';
import { aFile, aSent, PHONE } from './family-message.builder';

const SECOND = '+966500000002';
const factsWith = async (over: Partial<typeof STORED> = {}, row = aRow()) =>
  (await storedFacts(over).service.of([row], NOW)).get('finished');
const older = aPackage({ id: 'older' });
const next = aPackage({ id: 'next', paid: 0 });
const own = aPackage({ id: 'own', paid: 0 });

describe('RenewalFactsService: what is known about a finished package', () => {
  it('a family that did nothing since', async () => {
    const expected: RenewalFacts = {
      student: { id: 'student-1', name: 'سارة أحمد', status: 'active' },
      guardian: { id: 'guardian-1', tz: 'Asia/Riyadh', phones: [PHONE] },
      finished: aPackage(),
      after: [],
      own: null,
      paused: false,
      lessonOpen: false,
      optedOut: false,
      receiptWaiting: false,
      written: null,
      said: null,
      staffWrote: false,
    };
    expect(await factsWith()).toEqual(expected);
  });

  it('after: the later packages that are not cancelled; the own one stands apart', async () => {
    const cancelled = aPackage({ id: 'undone', status: 'cancelled' });
    const packages = [older, aPackage(), own, cancelled, next];
    const facts = await factsWith({ packages, ownId: 'own' });
    expect(facts?.after).toEqual([next]);
    expect(facts?.own).toEqual(own);
  });

  it('every number of the family, the main one first and once', async () => {
    const facts = await factsWith({ phones: [SECOND, PHONE] });
    expect(facts?.guardian.phones).toEqual([PHONE, SECOND]);
  });

  it.each([
    ['the student is paused', { student: { ...STORED.student, status: 'paused' as const } }],
    ['a pause is open or planned', { paused: ['student-1'] }],
    ['the package itself is paused', { packages: [aPackage({ status: 'paused' })] }],
  ])('paused: %s', async (_name, over) => {
    expect(await factsWith(over)).toMatchObject({ paused: true });
  });

  it('a lesson without an outcome, and a stop on any number of the family', async () => {
    const facts = await factsWith({
      openLessons: ['student-1'],
      phones: [PHONE, SECOND],
      stopped: [SECOND],
    });
    expect(facts).toMatchObject({ lessonOpen: true, optedOut: true });
  });

  it('written and staffWrote read the messages of the family', async () => {
    const byHand = aSent({ template_key: 'package_finished', template_params: { '1': 'سارة' } });
    const facts = await factsWith({ messages: [byHand] });
    expect(facts).toMatchObject({ written: 'this_child', staffWrote: true });
    const later = await factsWith({ messages: [byHand] }, aRow({ changed_at: ago(0.5) }));
    expect(later).toMatchObject({ written: 'this_child', staffWrote: false });
  });
});

describe('receiptWaiting: a file around the last lesson that no payment answers', () => {
  const waiting = async (hours: number, paymentTimes: string[] = []) => {
    const messages = [aFile({ created_at: ago(hours) })];
    return (await factsWith({ messages, paymentTimes }))?.receiptWaiting;
  };

  it('from 3 days before the last lesson to 2 days after it', async () => {
    expect(await waiting(48 + 72)).toBe(true);
    expect(await waiting(48 + 72.1)).toBe(false);
    expect(await waiting(0)).toBe(true);
    const messages = [aFile({ created_at: ago(-0.1) })];
    expect(await factsWith({ messages })).toMatchObject({ receiptWaiting: false });
  });

  it('a payment entered after the file settles it, one before it does not', async () => {
    expect(await waiting(10, [ago(9)])).toBe(false);
    expect(await waiting(10, [ago(11)])).toBe(true);
  });
});

describe('RenewalFactsService reads in batches', () => {
  it('two packages of one family: every read runs once', async () => {
    const both = [aPackage(), aPackage({ id: 'other' })];
    const { service, reads, families, packages } = storedFacts({ packages: both });
    reads.students.mockResolvedValue(
      new Map([
        ['finished', STORED.student],
        ['other', { ...STORED.student, id: 'student-2' }],
      ]),
    );
    await service.of([aRow(), aRow({ subscription_id: 'other' })], NOW);
    const all = [...Object.values(reads), ...Object.values(families), packages.studentBalances];
    expect(all.map((read) => read.mock.calls.length)).toEqual(all.map(() => 1));
    expect(reads.students).toHaveBeenCalledWith(['finished', 'other']);
    expect(reads.pausedStudents).toHaveBeenCalledWith(['student-1', 'student-2']);
    expect(families.phones).toHaveBeenCalledWith(['guardian-1']);
    expect(families.messages).toHaveBeenCalledWith([PHONE], ago(48 + 120));
  });

  it('the own package is asked for after the packages: one made in between is never «later»', async () => {
    const { service, reads, packages } = storedFacts();
    await service.of([aRow()], NOW);
    const [read] = packages.studentBalances.mock.invocationCallOrder;
    const [asked] = reads.ownPackages.mock.invocationCallOrder;
    expect(asked).toBeGreaterThan(Number(read));
  });

  it('messages reach back before the last step, when that is older', async () => {
    const { service, families } = storedFacts();
    await service.of([aRow({ changed_at: ago(400) })], NOW);
    expect(families.messages).toHaveBeenCalledWith([PHONE], ago(400 + 48));
  });

  it('a package without a last lesson ended when it was found', async () => {
    const { balance } = aPackage();
    const packages = [aPackage({ balance: { ...balance, ended_at: null } })];
    const messages = [aFile({ created_at: ago(3.5) })];
    expect(await factsWith({ packages, messages })).toMatchObject({ receiptWaiting: true });
  });

  it('a package that cannot be read is left out', async () => {
    expect(await factsWith({ packages: [older] })).toBeUndefined();
    const { service, reads } = storedFacts();
    reads.students.mockResolvedValue(new Map());
    expect(await service.of([aRow()], NOW)).toEqual(new Map());
  });

  it('no rows: no read', async () => {
    const { service, reads, families } = storedFacts();
    expect(await service.of([], NOW)).toEqual(new Map());
    expect(reads.students).not.toHaveBeenCalled();
    expect(families.messages).not.toHaveBeenCalled();
  });
});
