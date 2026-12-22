import { describe, expect, it } from 'vitest';
import type { CrmContactLinkIds } from '../../contracts';
import { contactType, nameSource } from '..';

const NONE: CrmContactLinkIds = { lead_id: null, guardian_id: null, teacher_id: null };
const LEAD = 'e1000000-0000-4000-8000-000000000001';
const GUARDIAN = 'e1000000-0000-4000-8000-000000000002';
const TEACHER = 'e1000000-0000-4000-8000-000000000003';

interface Case {
  name: string;
  links: Partial<CrmContactLinkIds>;
  type: string;
  source: string;
}

const G = { guardian_id: GUARDIAN };
const T = { teacher_id: TEACHER };
const L = { lead_id: LEAD };
const cases: readonly Case[] = [
  { name: 'no link', links: {}, type: 'contact', source: 'typed' },
  { name: 'a lead', links: L, type: 'lead', source: 'lead' },
  { name: 'a teacher', links: T, type: 'teacher', source: 'teacher' },
  { name: 'a guardian', links: G, type: 'guardian', source: 'guardian' },
  { name: 'a lead and a teacher', links: { ...L, ...T }, type: 'teacher', source: 'teacher' },
  { name: 'a lead and a guardian', links: { ...L, ...G }, type: 'guardian', source: 'guardian' },
  { name: 'a teacher and a guardian', links: { ...T, ...G }, type: 'guardian', source: 'guardian' },
  { name: 'all three', links: { ...L, ...T, ...G }, type: 'guardian', source: 'guardian' },
];

describe('contactType and nameSource: guardian > teacher > lead (docs/77 «Official records win»)', () => {
  it.each(cases)('$name', ({ links, type, source }) => {
    expect(contactType({ ...NONE, ...links })).toBe(type);
    expect(nameSource({ ...NONE, ...links })).toBe(source);
  });
});
