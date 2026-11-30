import type { AssistantTermsView } from '@ab/money';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { earningsTermsLines } from './earnings-terms';

const p = t.assistantPortal.earnings;

const terms = (over: Partial<AssistantTermsView>): AssistantTermsView => ({
  assistant_id: 'a1',
  commission: null,
  salary: null,
  renewal_share_percent: 0,
  ...over,
});

describe('earningsTermsLines', () => {
  it('no lines without terms or with both parts unset', () => {
    expect(earningsTermsLines(null)).toEqual({ salary: null, commission: null });
    expect(earningsTermsLines(terms({}))).toEqual({ salary: null, commission: null });
  });

  it('the salary line names its amount', () => {
    const salary = { amount: 100, currency: 'USD', starts_on: '2026-10-01' };
    const lines = earningsTermsLines(terms({ salary }));
    expect(lines.salary).toContain('100');
    expect(lines.commission).toBeNull();
  });

  it('a percent commission names its value and the renewal share when it is on', () => {
    const commission = {
      type: 'percent' as const,
      value: 10,
      currency: null,
      starts_on: '2026-10-01',
    };
    const lines = earningsTermsLines(terms({ commission, renewal_share_percent: 40 }));
    expect(lines.commission?.text).toBe(p.commissionPercent.replace('{value}', '10'));
    expect(lines.commission?.note).toContain('40');
    expect(lines.commission?.note.startsWith(p.commissionNote.split('{n}')[0] ?? '-')).toBe(true);
  });

  it('a fixed commission names its amount; renewal off reads its own note', () => {
    const commission = {
      type: 'fixed' as const,
      value: 25,
      currency: 'USD',
      starts_on: '2026-10-01',
    };
    const lines = earningsTermsLines(terms({ commission }));
    expect(lines.commission?.text).toContain('25');
    const off = p.commissionNoteRenewalOff.split('{date}')[0] ?? '-';
    expect(lines.commission?.note.startsWith(off)).toBe(true);
  });
});
