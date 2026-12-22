import { describe, expect, it } from 'vitest';
import { stageOf } from '@/modules/messaging/numbers/crm/contacts/contact/crm-contact-detail.mapper';

const RANKED = [
  'active',
  'pending_renewal',
  'trial',
  'pending_subscription',
  'new',
  'paused',
  'expired',
  'churned',
] as const;
const student = (status: string, n: number) => ({
  ...{ id: `s${n}`, status, code: null, created_at: `2026-01-0${n}T00:00:00Z` },
});

describe("a family's stage: its best student's status, as crm_contacts_page ranks it", () => {
  it.each(RANKED.slice(0, -1).map((best, at) => [best, RANKED.slice(at + 1)] as const))(
    '%s outranks every status after it',
    (best, worse) => {
      const students = [...worse, best].map((s, n) => student(s, n + 1));
      expect(stageOf(students, 'contacted')).toBe(`student:${best}`);
    },
  );

  it('the oldest wins a tie; no student falls back to the lead, then to none', () => {
    expect(stageOf([student('new', 1), student('new', 2)], null)).toBe('student:new');
    expect(stageOf([], 'contacted')).toBe('lead:contacted');
    expect(stageOf([], null)).toBeNull();
  });
});
