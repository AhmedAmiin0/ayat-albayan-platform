import { aPipelineCard } from '@ab/shared/testing';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { cardName, reasonText, spokenName } from '@/features/sales/pipeline/api';

const clock = { cycle: '12' as const, locale: 'ar' as const };
const NOW = new Date('2026-12-30T10:00:00.000Z');

describe('the pipeline words', () => {
  it('names a card by its name, else its number, else «عميل بلا اسم»', () => {
    const long = 'س'.repeat(60);
    expect(cardName(aPipelineCard().named(long).build())).toBe(long);
    expect(cardName(aPipelineCard().named(null).withPhone('+966598917071').build())).toBe(
      '+966 59 891 7071',
    );
    expect(cardName(aPipelineCard().named(' ').withPhone(null).build())).toBe(
      t.crm.pipeline.card.noName,
    );
  });

  it('isolates a number used as a name inside a sentence', () => {
    const spoken = spokenName(aPipelineCard().named(null).withPhone('+966598917071').build());
    expect(spoken.startsWith('\u2066')).toBe(true);
    expect(spoken.endsWith('\u2069')).toBe(true);
  });

  it('fills the trial time, and says «خلال دقائق» for a follow-up already due', () => {
    const ahead = reasonText({
      reason: 'trial_ahead',
      at: '2027-01-02T10:00:00.000Z',
      clock,
      now: NOW,
    });
    expect(ahead).not.toContain('{day}');
    expect(ahead).not.toContain('{time}');
    const due = reasonText({
      reason: 'follow_up',
      at: '2026-12-30T09:00:00.000Z',
      clock,
      now: NOW,
    });
    expect(due).toContain(t.crm.pipeline.move.soon);
    expect(reasonText({ reason: 'lost', at: null, clock, now: NOW })).toBe(
      t.crm.pipeline.reasons.lost,
    );
  });
});
