import { describe, expect, it } from 'vitest';
import { crmContactLinks, crmPickContact } from '../contact-links';

const G = { id: 'g1', name: 'أم سارة' };
const T = { id: 't1', name: 'المعلمة هند' };
const L = { id: 'l1', name: 'عميل' };

describe('crmContactLinks: what a phone resolves to (docs/77 §4)', () => {
  it('keeps every record and names the person after the guardian first', () => {
    expect(crmContactLinks({ guardian: G, teacher: T, lead: L })).toEqual({
      guardian_id: 'g1',
      teacher_id: 't1',
      lead_id: 'l1',
      display_name: 'أم سارة',
    });
  });

  it('then the teacher, then the lead', () => {
    expect(crmContactLinks({ guardian: null, teacher: T, lead: L }).display_name).toBe(
      'المعلمة هند',
    );
    expect(crmContactLinks({ guardian: null, teacher: null, lead: L }).display_name).toBe('عميل');
  });

  it('a lead with no name leaves the name to the next record, or none', () => {
    expect(
      crmContactLinks({ guardian: null, teacher: null, lead: { id: 'l2', name: null } }),
    ).toEqual({
      guardian_id: null,
      teacher_id: null,
      lead_id: 'l2',
      display_name: null,
    });
    expect(crmContactLinks({ guardian: null, teacher: null, lead: null }).display_name).toBeNull();
  });
});

describe('crmPickContact: the contact a phone joins', () => {
  const holders = { guardian: 'cg', teacher: 'ct', lead: 'cl' };

  it('the guardian holder first, then the teacher, then the lead', () => {
    expect(crmPickContact({ holders, identity: 'ci' })).toBe('cg');
    expect(crmPickContact({ holders: { ...holders, guardian: null }, identity: 'ci' })).toBe('ct');
    expect(
      crmPickContact({ holders: { guardian: null, teacher: null, lead: 'cl' }, identity: 'ci' }),
    ).toBe('cl');
  });

  it("else the phone's own identity, else none (a new contact)", () => {
    const none = { guardian: null, teacher: null, lead: null };
    expect(crmPickContact({ holders: none, identity: 'ci' })).toBe('ci');
    expect(crmPickContact({ holders: none, identity: null })).toBeNull();
  });
});
