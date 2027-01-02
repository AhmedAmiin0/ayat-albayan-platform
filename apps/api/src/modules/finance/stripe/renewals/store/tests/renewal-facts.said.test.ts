import { describe, expect, it } from 'vitest';
import type { FamilyMessage } from '@/modules/finance/stripe/renewals/store/store.types';
import { ago, aRow, NOW } from '@/modules/finance/stripe/renewals/tests/renewal.builder';
import { storedFacts } from './facts.fakes';
import { aTeachers, wrote } from './family-message.builder';

/** The last lesson of the package ended 48 hours ago. */
const said = async (messages: FamilyMessage[], paymentTimes: string[] = []) =>
  (await storedFacts({ messages, paymentTimes }).service.of([aRow()], NOW)).get('finished')?.said;

describe('said: what the family wrote about the renewal before our first message', () => {
  it.each([
    ['حولت المبلغ', 'paid'],
    ['لا نريد التجديد شكرًا', 'no'],
    ['كم السعر؟', null],
  ])('«%s»: %s', async (body, answer) => {
    expect(await said([wrote(body)])).toBe(answer);
  });

  it('counts from the last lesson, also before the package was found finished', async () => {
    expect(await said([wrote('حولت المبلغ', { created_at: ago(47) })])).toBe('paid');
    expect(await said([wrote('حولت المبلغ', { created_at: ago(48) })])).toBeNull();
  });

  it('a payment entered later answers it, one from before does not', async () => {
    const rows = [wrote('حولت المبلغ', { created_at: ago(10) })];
    expect(await said(rows, [ago(9)])).toBeNull();
    expect(await said(rows, [ago(11)])).toBe('paid');
  });

  it('a word about money goes before a no', async () => {
    const rows = [wrote('حولت', { created_at: ago(3) }), wrote('لا', { created_at: ago(2) })];
    expect(await said(rows)).toBe('paid');
  });

  it('what answers a lesson, a teacher or the calls number says nothing here', async () => {
    const no = { created_at: ago(2) };
    expect(await said([wrote('لا', { ...no, lesson_id: 'lesson-1' })])).toBeNull();
    expect(await said([aTeachers({ created_at: ago(3) }), wrote('لا', no)])).toBeNull();
    expect(await said([wrote('لا', { ...no, line: 'calls' })])).toBeNull();
  });
});
