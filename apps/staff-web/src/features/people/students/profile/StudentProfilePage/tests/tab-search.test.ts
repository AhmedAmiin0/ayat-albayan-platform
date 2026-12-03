import { describe, expect, it } from 'vitest';
import {
  studentTabSearch,
  studentTabSearchOf,
} from '@/features/people/students/profile/StudentProfilePage';

describe('student file ?tab= (docs/66 §1)', () => {
  it('reads a known tab and drops anything else to the default', () => {
    expect(studentTabSearch.parse({ tab: 'payments' })).toEqual({ tab: 'payments' });
    expect(studentTabSearch.parse({ tab: 'billing' })).toEqual({ tab: undefined });
    expect(studentTabSearch.parse({ tab: 3 })).toEqual({ tab: undefined });
    expect(studentTabSearch.parse({})).toEqual({ tab: undefined });
  });

  it('the course tab leaves ?tab= out', () => {
    expect(studentTabSearchOf('course')).toEqual({ tab: undefined });
    expect(studentTabSearchOf('family')).toEqual({ tab: 'family' });
  });
});
