import { describe, expect, it } from 'vitest';
import type { CrmContactLinkIds } from '../../contracts';
import { mergeRefusal } from '..';

const NONE: CrmContactLinkIds = { lead_id: null, guardian_id: null, teacher_id: null };
const id = (n: number) => `e1000000-0000-4000-8000-00000000000${n}`;
const links = (patch: Partial<CrmContactLinkIds>): CrmContactLinkIds => ({ ...NONE, ...patch });

describe('mergeRefusal (docs/77 «Merging»)', () => {
  it('refuses two guardians: two families, not duplicates', () => {
    expect(mergeRefusal(links({ guardian_id: id(1) }), links({ guardian_id: id(2) }))).toBe(
      'two_guardians',
    );
  });

  it('refuses two teachers', () => {
    expect(mergeRefusal(links({ teacher_id: id(1) }), links({ teacher_id: id(2) }))).toBe(
      'two_teachers',
    );
  });

  it('names the guardians first when both rules hold', () => {
    const both = (n: number) => links({ guardian_id: id(n), teacher_id: id(n + 2) });
    expect(mergeRefusal(both(1), both(2))).toBe('two_guardians');
  });

  it('lets two leads merge', () => {
    expect(mergeRefusal(links({ lead_id: id(1) }), links({ lead_id: id(2) }))).toBeNull();
  });

  it('lets a guardian take a teacher, a lead or a bare contact, either way round', () => {
    const guardian = links({ guardian_id: id(1) });
    const others = [links({ teacher_id: id(2) }), links({ lead_id: id(3) }), NONE];
    for (const other of others) {
      expect(mergeRefusal(guardian, other)).toBeNull();
      expect(mergeRefusal(other, guardian)).toBeNull();
    }
  });

  it('lets a teacher take a lead or a bare contact, either way round', () => {
    const teacher = links({ teacher_id: id(1) });
    expect(mergeRefusal(teacher, NONE)).toBeNull();
    expect(mergeRefusal(links({ lead_id: id(3) }), teacher)).toBeNull();
  });

  it('lets two bare contacts merge', () => {
    expect(mergeRefusal(NONE, NONE)).toBeNull();
  });
});
