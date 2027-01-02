import { describe, expect, it } from 'vitest';
import ar from '../../../../../i18n/ar.json' with { type: 'json' };
import {
  renewalPreviewSchema,
  renewalProblemSchema,
  renewalVerdictSchema,
  renewalWhySchema,
} from '../package-renewal.schemas';

const { why, preview } = ar.paymentLinks.auto;

const ROW = {
  subscription_id: '5b000000-0000-4000-8000-000000000001',
  student: { id: '5c000000-0000-4000-8000-000000000001', name: 'طالب' },
  ended_at: '2027-01-02T10:00:00+00:00',
  verdict: 'send',
  last_price: 100,
  last_currency: 'SAR',
  amount: 100,
  currency: 'SAR',
  original: null,
  text: 'نص الرسالة',
};

describe('the names of a package renewal', () => {
  it('a verdict stands in the order it is checked', () => {
    expect(renewalVerdictSchema.options).toEqual([
      'came_back',
      'renewed',
      'left',
      'already_written',
      'paused',
      'maybe_written',
      'unpaid_package',
      'owes',
      'sent_file',
      'opted_out',
      'lesson_open',
      'not_ready',
      'price',
      'send',
    ]);
  });

  it('every reason an assistant is told has its words, and no words are left over', () => {
    expect([...renewalWhySchema.options].sort()).toEqual(Object.keys(why).sort());
  });

  it('every verdict has words: its own in the list, else those of the reason', () => {
    const named = new Set([...Object.keys(preview), ...Object.keys(why)]);
    expect(renewalVerdictSchema.options.filter((v) => !named.has(v))).toEqual([]);
  });

  it('every problem has its words', () => {
    expect([...renewalProblemSchema.options].sort()).toEqual(Object.keys(preview.problems).sort());
  });
});

describe('renewalPreviewSchema', () => {
  it('a row that gets the message carries its price and its text', () => {
    expect(renewalPreviewSchema.parse({ problems: [], rows: [ROW] }).rows).toEqual([ROW]);
  });

  it('a row that gets none has no new price and no text', () => {
    const row = { ...ROW, verdict: 'paused', amount: null, currency: null, text: null };
    expect(renewalPreviewSchema.parse({ problems: ['payments_off'], rows: [row] })).toEqual({
      problems: ['payments_off'],
      rows: [row],
    });
  });

  it('a converted price carries what the family was quoted', () => {
    const original = { amount: 8, currency: 'OMR' };
    const { rows } = renewalPreviewSchema.parse({ problems: [], rows: [{ ...ROW, original }] });
    expect(rows[0]?.original).toEqual(original);
  });

  it('an unknown verdict or problem is refused', () => {
    const bad = [
      { problems: [], rows: [{ ...ROW, verdict: 'maybe' }] },
      { problems: ['other'], rows: [] },
    ];
    expect(bad.map((v) => renewalPreviewSchema.safeParse(v).success)).toEqual([false, false]);
  });
});
