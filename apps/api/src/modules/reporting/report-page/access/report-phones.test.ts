import { describe, expect, it } from 'vitest';
import { pageFacts } from '@/modules/reporting/report-page/report-page.fakes';
import { maskPhone, phoneChoices, phoneOf } from './report-phones';

// Invented numbers (+1 555 range): no real phone.
describe('report code targets', () => {
  it('the family only, masked to its last two digits', () => {
    expect(phoneChoices({ facts: pageFacts(), sent: true })).toEqual([
      { to: 'family', masked: '••••01' },
    ]);
    expect(maskPhone('+15550000099')).toBe('••••99');
  });

  it("the teacher's number is never read nor offered", () => {
    const facts = pageFacts();
    expect(facts.teacher).not.toHaveProperty('phone_e164');
    expect(JSON.stringify(phoneChoices({ facts, sent: true }))).not.toContain('teacher');
  });

  it("the guardian's phone ON FILE; a guardian without one is no choice", () => {
    const facts = pageFacts();
    expect(phoneOf({ facts, sent: true }, 'family')).toBe('+15550000001');
    const noGuardian = { ...facts, student: { ...facts.student, guardian: null } };
    expect(phoneChoices({ facts: noGuardian, sent: true })).toEqual([]);
  });

  it('before the report was sent to the family: no choice at all', () => {
    const facts = pageFacts();
    expect(phoneChoices({ facts, sent: false })).toEqual([]);
    expect(phoneOf({ facts, sent: false }, 'family')).toBeNull();
  });
});
